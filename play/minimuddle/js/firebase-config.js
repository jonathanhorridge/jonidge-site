/* Firebase WEB config for the shared invite project (jonidge-referrals), from /workspace/referrals/firebase-config/web.json.
 * Client config, not secrets. It is INERT while MG_CONFIG.features.referrals is false (the shipped default): the invite module
 * never runs, the Firebase SDK is never downloaded and nothing touches the network. Even with the flag on, test mode
 * (automation / localhost / ?referrals=1 / MG_TEST_MODE) is blocked from creating a live connection (see invite.js testMode()). */
window.MG_FIREBASE_CONFIG = {
  "apiKey": "AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0",
  "authDomain": "jonidge-referrals.firebaseapp.com",
  "projectId": "jonidge-referrals",
  "storageBucket": "jonidge-referrals.firebasestorage.app",
  "messagingSenderId": "1016224533613",
  "appId": "1:1016224533613:web:343735acda0f1bf2a10364"
};
