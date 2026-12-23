import LegalPage from "@/components/LegalPage";

export const metadata = {
  title: "Delete your account | Sabię",
  description:
    "How to delete your Sabię account and what happens to your data when you do.",
};

export default function DeleteAccountPage() {
  return (
    <LegalPage title="Delete your account" updated="20 December 2026">
      <p>You can delete your Sabię account yourself, from inside the app, and you do not need to ask us first. If you cannot open the app, you can ask us to do it for you.</p>

      <h2>1. In the app</h2>
      <p>Open the menu, tap <strong>Settings</strong>, scroll to the bottom and tap <strong>Delete Account</strong>. You will be asked to confirm. Once you confirm, the deletion starts immediately and cannot be undone.</p>

      <h2>2. If you cannot open the app</h2>
      <p>Email <a href="mailto:hello@sabieapp.com">hello@sabieapp.com</a> from the address on your account and ask us to delete it. Write <strong>Delete my account</strong> in the subject so it is not missed. We will confirm by reply, and we will carry out the deletion within 30 days of receiving the request.</p>
      <p>We will only act on a request sent from the email address the account uses, because that is the only way we can tell it is you.</p>

      <h2>3. What is deleted</h2>
      <p>Everything below is removed and cannot be recovered:</p>
      <ul>
        <li>Your profile, including your name, email address, photograph and bio</li>
        <li>Your trips and everything saved inside them</li>
        <li>Your messages and the conversations they belong to</li>
        <li>Who you follow and who follows you</li>
        <li>Every photograph and file you uploaded</li>
        <li>Your sign in itself, so the account no longer exists</li>
      </ul>

      <h2>4. What is kept, and why</h2>
      <p>One thing is kept. A booking you have already made stays on the record of the business you booked with, <strong>with your name and contact details removed</strong>, so that it reads as a booking with no person attached.</p>
      <p>We keep it because it is the business own record of work they did and money they took, and because we are required to keep records of transactions. It can no longer be traced back to you, and nobody can use it to contact you.</p>

      <h2>5. How long it takes</h2>
      <p>A deletion you start in the app happens straight away. A deletion you ask us for by email is carried out within 30 days. Backups taken before the deletion are overwritten on their normal cycle, within 90 days.</p>

      <h2>6. If you are a business on Sabię</h2>
      <p>This page is for travellers. If you run a business listed on Sabię and want your listing and your account removed, email <a href="mailto:hello@sabieapp.com">hello@sabieapp.com</a> and say so. We will tell you what happens to any bookings you have taken and any money owed to you before anything is deleted.</p>

      <h2>7. Contact</h2>
      <p><a href="mailto:hello@sabieapp.com">hello@sabieapp.com</a></p>
      <p>Sabię Ltd, 20 Wenlock Road, London, N1 7GU, United Kingdom</p>
    </LegalPage>
  );
}
