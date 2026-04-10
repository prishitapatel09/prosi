const admin = require('firebase-admin');
const config = require('./index');
const logger = require('./logger');

let firebaseApp = null;

function initializeFirebase() {
  if (firebaseApp) return firebaseApp;

  if (!config.firebase.projectId) {
    logger.warn('Firebase credentials not configured — push notifications disabled');
    return null;
  }

  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        clientEmail: config.firebase.clientEmail,
        privateKey: config.firebase.privateKey,
      }),
    });
    logger.info('Firebase initialized successfully');
    return firebaseApp;
  } catch (error) {
    logger.error('Firebase initialization failed', { error: error.message });
    return null;
  }
}

function getMessaging() {
  const app = initializeFirebase();
  if (!app) return null;
  return admin.messaging();
}

module.exports = { initializeFirebase, getMessaging };
