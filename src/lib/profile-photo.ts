/**
 * Your own picture, from the website.
 *
 * The site could READ a profile photograph from the day it shipped and never
 * once let you set one. Signing in with Google carried a photoURL across, so
 * those accounts had a face by accident; anyone who signed up with an email
 * address had a coloured circle with a letter in it and nowhere to go.
 * Reported 26 Dec by the founder, who has one account of each and saw only
 * the letter.
 *
 * IT MIRRORS THE TRAVELLER APP EXACTLY, and that is deliberate rather than
 * lazy. contexts/ProfileContext.js in sabie-v53-main writes the same storage
 * path, the same cache header, the same cache-busting parameter and the same
 * three Firestore fields. A second convention here would mean a photograph
 * set on the website and a photograph set on the phone living in two places,
 * and whichever surface you looked at would be telling you something
 * different about yourself.
 *
 * The path is FIXED, `profileImages/{uid}`, so a new upload replaces the old
 * one rather than growing a pile of orphans nobody deletes. The rule in
 * sabie-v53-main/storage.rules:155 allows exactly the owner to write there,
 * and the file is world readable because the badge, the trip member list and
 * the chat all render it to people who are not you.
 */
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc } from "firebase/firestore";
import { storage, db } from "@/lib/firebase";

/** Five megabytes. A phone photograph is one to four. */
export const MAX_BYTES = 5 * 1024 * 1024;

/**
 * NO HEIC, which is what an iPhone shoots by default. Safari renders it and
 * Chrome does not, so accepting it means a picture that looks right on the
 * phone that uploaded it and is broken everywhere else. iOS converts to JPEG
 * when the picker is given a list that excludes it, which is why the list is
 * narrow rather than `image/*`.
 */
export const ACCEPT = "image/jpeg,image/png,image/webp";

const KINDS = ["image/jpeg", "image/png", "image/webp"];

/**
 * What is wrong with this file, in words a person can act on, or null.
 * Pure, so it is tested without Firebase.
 */
export function photoProblem(file: { type?: string; size?: number } | null): string | null {
  if (!file) return "No picture was chosen.";
  if (!file.type || !KINDS.includes(file.type)) {
    return "That has to be a JPEG, a PNG or a WebP picture.";
  }
  if (typeof file.size !== "number" || file.size <= 0) return "That picture is empty.";
  if (file.size > MAX_BYTES) return "That picture is over 5MB. Choose a smaller one.";
  return null;
}

/** The one path, shared with the app. */
export function storagePathFor(uid: string): string {
  return `profileImages/${uid}`;
}

/**
 * THE CACHE BUST, and it is not optional.
 *
 * The path is fixed and the file is cached for a year, so a re-upload returns
 * the SAME download URL and every surface keeps serving the old picture. The
 * app learned this the hard way and the note is still in its ProfileContext.
 * A unique `v` makes the URL new even though the file is not.
 */
export function bustCache(url: string, stamp: number): string {
  return `${url}${url.includes("?") ? "&" : "?"}v=${stamp}`;
}

/**
 * Upload, then point the profile at it. Returns the URL that was stored.
 *
 * The RAW storage URL is stored, not a CDN one: the app rewrites Firebase
 * URLs to its CDN at read time (utils/cdnUrl.js), so writing a rewritten URL
 * here would be rewritten twice.
 */
export async function uploadProfilePhoto(uid: string, file: File): Promise<string> {
  const problem = photoProblem(file);
  if (problem) throw new Error(problem);

  const fileRef = ref(storage, storagePathFor(uid));
  await uploadBytes(fileRef, file, {
    contentType: file.type,
    cacheControl: "public, max-age=31536000",
  });
  const raw = await getDownloadURL(fileRef);
  const stamp = Date.now();
  const url = bustCache(raw, stamp);

  // The same three fields the app writes. updatedAt and _updateTimestamp are
  // what the phone's own cache watches, so a photograph set here shows up
  // there without the app being reinstalled.
  await updateDoc(doc(db, "users", uid), {
    profileImage: url,
    updatedAt: new Date(),
    _updateTimestamp: stamp,
  });
  return url;
}
