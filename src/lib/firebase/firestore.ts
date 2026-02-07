import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { getFirestoreDb, isFirebaseConfigured } from "./config";
import { Message, Conversation, UserMemory } from "@/types";
import { AppConfig } from "@/types/config";

const DEFAULT_USER_ID = "default-user"; // Replace with actual auth in production

// Config Operations
export async function getConfig(): Promise<Partial<AppConfig> | null> {
  if (!isFirebaseConfigured()) {
    // Firebase not configured - return null silently
    return null;
  }

  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const docRef = doc(db, "config", DEFAULT_USER_ID);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? (docSnap.data() as Partial<AppConfig>) : null;
  } catch (error) {
    // Only log if it's not a configuration issue
    if (!String(error).includes("offline") && !String(error).includes("PERMISSION_DENIED")) {
      console.error("Error getting config:", error);
    }
    return null;
  }
}

export async function saveConfig(config: Partial<AppConfig>): Promise<boolean> {
  if (!isFirebaseConfigured()) {
    // Firebase not configured - return false silently
    return false;
  }

  const db = getFirestoreDb();
  if (!db) return false;

  try {
    const docRef = doc(db, "config", DEFAULT_USER_ID);
    await setDoc(docRef, { ...config, updatedAt: serverTimestamp() }, { merge: true });
    return true;
  } catch (error) {
    if (!String(error).includes("offline") && !String(error).includes("PERMISSION_DENIED")) {
      console.error("Error saving config:", error);
    }
    return false;
  }
}

// Conversation Operations
export async function saveConversation(
  conversationId: string,
  messages: Message[],
  title?: string
): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  const db = getFirestoreDb();
  if (!db) return false;

  try {
    const convRef = doc(
      db,
      "users",
      DEFAULT_USER_ID,
      "conversations",
      conversationId
    );
    await setDoc(
      convRef,
      {
        title: title || messages[0]?.content.slice(0, 50) || "New Conversation",
        messageCount: messages.length,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );

    // Save messages
    for (const message of messages) {
      const msgRef = doc(
        db,
        "users",
        DEFAULT_USER_ID,
        "conversations",
        conversationId,
        "messages",
        message.id
      );
      await setDoc(msgRef, {
        ...message,
        timestamp: Timestamp.fromDate(new Date(message.timestamp)),
      });
    }

    return true;
  } catch (error) {
    console.error("Error saving conversation:", error);
    return false;
  }
}

export async function getConversation(
  conversationId: string
): Promise<Message[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getFirestoreDb();
  if (!db) return [];

  try {
    const messagesRef = collection(
      db,
      "users",
      DEFAULT_USER_ID,
      "conversations",
      conversationId,
      "messages"
    );
    const q = query(messagesRef, orderBy("timestamp", "asc"));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
      timestamp: doc.data().timestamp?.toDate() || new Date(),
    })) as Message[];
  } catch (error) {
    console.error("Error getting conversation:", error);
    return [];
  }
}

export async function getRecentConversations(
  limitCount: number = 10
): Promise<Conversation[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getFirestoreDb();
  if (!db) return [];

  try {
    const convsRef = collection(db, "users", DEFAULT_USER_ID, "conversations");
    const q = query(convsRef, orderBy("updatedAt", "desc"), limit(limitCount));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date(),
    })) as Conversation[];
  } catch (error) {
    console.error("Error getting recent conversations:", error);
    return [];
  }
}

// Memory Operations
export async function saveMemory(memory: Omit<UserMemory, "id">): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const memoriesRef = collection(db, "users", DEFAULT_USER_ID, "memory");
    const docRef = await addDoc(memoriesRef, {
      ...memory,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error saving memory:", error);
    return null;
  }
}

export async function getMemories(type?: string): Promise<UserMemory[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getFirestoreDb();
  if (!db) return [];

  try {
    const memoriesRef = collection(db, "users", DEFAULT_USER_ID, "memory");
    let q = query(memoriesRef, orderBy("createdAt", "desc"), limit(50));

    if (type) {
      q = query(
        memoriesRef,
        where("type", "==", type),
        orderBy("createdAt", "desc"),
        limit(50)
      );
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as UserMemory[];
  } catch (error) {
    console.error("Error getting memories:", error);
    return [];
  }
}

export async function clearAllMemory(): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  const db = getFirestoreDb();
  if (!db) return false;

  try {
    // Clear memories
    const memoriesRef = collection(db, "users", DEFAULT_USER_ID, "memory");
    const memoriesSnapshot = await getDocs(memoriesRef);
    for (const doc of memoriesSnapshot.docs) {
      await deleteDoc(doc.ref);
    }

    // Clear conversations
    const convsRef = collection(db, "users", DEFAULT_USER_ID, "conversations");
    const convsSnapshot = await getDocs(convsRef);
    for (const convDoc of convsSnapshot.docs) {
      // Delete messages in each conversation
      const messagesRef = collection(convDoc.ref, "messages");
      const messagesSnapshot = await getDocs(messagesRef);
      for (const msgDoc of messagesSnapshot.docs) {
        await deleteDoc(msgDoc.ref);
      }
      await deleteDoc(convDoc.ref);
    }

    return true;
  } catch (error) {
    console.error("Error clearing memory:", error);
    return false;
  }
}
