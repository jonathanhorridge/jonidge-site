/* Firebase WEB config for the shared invite project (jonidge-referrals). Client config, not a secret.
 * The invite module only uses this when Ads.flags.referralsEnabled is true (off by default), so this
 * file is just data: the Firebase SDK is never downloaded and no network request is made while the flag is off.
 * Tests and headless runs are also blocked from the live project (see referrals.js). */
window.LILYWARD_FIREBASE_CONFIG = {
  "apiKey": "AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0",
  "authDomain": "jonidge-referrals.firebaseapp.com",
  "projectId": "jonidge-referrals",
  "storageBucket": "jonidge-referrals.firebasestorage.app",
  "messagingSenderId": "1016224533613",
  "appId": "1:1016224533613:web:343735acda0f1bf2a10364"
};
