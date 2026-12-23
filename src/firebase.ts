import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { GiftKey, GiftRecord, WishCategory, WishRecord } from './utils/celebration';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationTypeValue,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogleForCloudSync(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function saveWishToFirestore(params: {
  senderName: string;
  category: WishCategory;
  message: string;
}): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return null;
  }

  const sanitizedName = params.senderName.trim().slice(0, 80);
  const sanitizedMessage = params.message.trim().slice(0, 1200);
  if (!sanitizedName || !sanitizedMessage) {
    return null;
  }

  const pathForWrite = 'wishes';
  try {
    const docRef = await addDoc(collection(db, pathForWrite), {
      senderName: sanitizedName,
      category: params.category,
      message: sanitizedMessage,
      authorUid: currentUser.uid,
      createdAt: serverTimestamp(),
      displayDate: '25 December',
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, pathForWrite);
  }
}

export async function saveGiftToFirestore(params: {
  senderName: string;
  category: WishCategory;
  giftKey: GiftKey;
  note: string;
}): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return null;
  }

  const sanitizedName = params.senderName.trim().slice(0, 80);
  const sanitizedNote = params.note.trim().slice(0, 400);
  if (!sanitizedName || !sanitizedNote) {
    return null;
  }

  const pathForWrite = 'gifts';
  try {
    const docRef = await addDoc(collection(db, pathForWrite), {
      senderName: sanitizedName,
      category: params.category,
      giftKey: params.giftKey,
      note: sanitizedNote,
      authorUid: currentUser.uid,
      createdAt: serverTimestamp(),
      displayDate: '25 December',
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, pathForWrite);
  }
}

export function subscribeOwnerWishesFromFirestore(
  onWishes: (wishes: WishRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const pathForSnapshot = 'wishes';
  const liveQuery = query(
    collection(db, pathForSnapshot),
    orderBy('createdAt', 'desc'),
    limit(100),
  );

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const items: WishRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawTs = data.createdAt;
        const isoDate =
          rawTs && typeof rawTs.toDate === 'function'
            ? rawTs.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: `fs-${docSnap.id}`,
          senderName: String(data.senderName ?? ''),
          category: data.category === 'Qarindosh' ? 'Qarindosh' : 'Dugona',
          message: String(data.message ?? ''),
          createdAt: isoDate,
          displayDate: String(data.displayDate ?? '25 December'),
          source: 'firestore',
        };
      });
      onWishes(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, pathForSnapshot);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeOwnerGiftsFromFirestore(
  onGifts: (gifts: GiftRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const pathForSnapshot = 'gifts';
  const liveQuery = query(
    collection(db, pathForSnapshot),
    orderBy('createdAt', 'desc'),
    limit(100),
  );

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const items: GiftRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawTs = data.createdAt;
        const isoDate =
          rawTs && typeof rawTs.toDate === 'function'
            ? rawTs.toDate().toISOString()
            : new Date().toISOString();
        const rawKey = String(data.giftKey ?? 'rose_bouquet');
        const giftKey: GiftKey =
          rawKey === 'silk_hijab' ||
          rawKey === 'golden_tasbih' ||
          rawKey === 'duas_keepsake'
            ? rawKey
            : 'rose_bouquet';
        return {
          id: `fsg-${docSnap.id}`,
          senderName: String(data.senderName ?? ''),
          category: data.category === 'Qarindosh' ? 'Qarindosh' : 'Dugona',
          giftKey,
          note: String(data.note ?? ''),
          createdAt: isoDate,
          displayDate: String(data.displayDate ?? '25 December'),
          source: 'firestore',
        };
      });
      onGifts(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, pathForSnapshot);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
