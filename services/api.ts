
import { User } from 'firebase/auth';
import { db } from './firebase';
import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  limit 
} from 'firebase/firestore';
import { Message } from '../types';

class ApiService {
  
  // --- USER SYNC (Firestore) ---
  async syncUser(user: User, details?: { bio?: string, lga?: string }) {
    if (!db) return null;
    try {
      const userRef = doc(db, 'users', user.uid);
      
      // Check if user exists to preserve existing data not in auth object
      const userSnap = await getDoc(userRef);
      const existingData = userSnap.exists() ? userSnap.data() : {};

      const data: any = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || existingData.displayName,
        photoURL: user.photoURL || existingData.photoURL,
        lastSeen: new Date(),
        isOnline: true,
        ...existingData // Merge existing fields like bio/lga if not overwritten
      };

      if (details?.bio) data.bio = details.bio;
      if (details?.lga) data.lga = details.lga;

      await setDoc(userRef, data, { merge: true });
      return data;
    } catch (error) {
      console.error("Firestore sync error:", error);
      return null;
    }
  }

  async searchUsers(queryText: string, currentUid: string) {
      if (!db) return [];
      try {
          // Simple prefix search
          const q = query(
              collection(db, "users"), 
              where("displayName", ">=", queryText),
              where("displayName", "<=", queryText + '\uf8ff'),
              limit(10)
          );
          const querySnapshot = await getDocs(q);
          const users: any[] = [];
          querySnapshot.forEach((doc) => {
              if (doc.id !== currentUid) {
                  const d = doc.data();
                  users.push({
                      id: d.uid,
                      name: d.displayName,
                      avatar: d.photoURL,
                      bio: d.bio,
                      lga: d.lga,
                      role: 'Member',
                      isOnline: d.isOnline
                  });
              }
          });
          return users;
      } catch (e) {
          console.error(e);
          return [];
      }
  }

  // --- CHAT HISTORY (Firestore) ---
  async getChatHistory(sessionId: string) {
      if (!db) return [];
      try {
          const q = query(
              collection(db, `sessions/${sessionId}/messages`), 
              orderBy("timestamp", "asc")
          );
          const snapshot = await getDocs(q);
          return snapshot.docs.map(doc => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                // Handle Firestore Timestamp conversion
                timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp) 
              };
          });
      } catch (e) {
          console.error("Fetch history error", e);
          return [];
      }
  }

  async saveMessage(sessionId: string, message: Message) {
      if (!db) return;
      try {
          // 1. Save message to subcollection
          await addDoc(collection(db, `sessions/${sessionId}/messages`), {
              ...message,
              timestamp: new Date()
          });
          
          // 2. Update session metadata (for recent chats list)
          await setDoc(doc(db, 'sessions', sessionId), {
              sessionId: sessionId,
              lastActive: new Date(),
              preview: message.text.substring(0, 50),
              userId: message.sender === 'user' ? (auth?.currentUser?.uid) : undefined
          }, { merge: true });
      } catch (e) {
          console.error("Save message error", e);
      }
  }

  // --- COMMUNITY (Firestore) ---
  async getTribes() {
    if (!db) return [];
    try {
        const snapshot = await getDocs(collection(db, "tribes"));
        const tribes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Seed if empty (Client-side seeding for first run)
        if (tribes.length === 0) {
            await this.seedTribes();
            return await this.getTribes();
        }
        return tribes;
    } catch (e) {
        return [];
    }
  }

  async seedTribes() {
      const tribes = [
        { name: 'Uyo Tech Connect', description: 'Developers & Designers', avatarBg: 'bg-blue-600', members: 120 },
        { name: 'Afang Lovers', description: 'Foodies of Akwa Ibom', avatarBg: 'bg-green-600', members: 340 },
        { name: 'Ibom Business', description: 'Entrepreneurs', avatarBg: 'bg-purple-600', members: 85 }
      ];
      for (const t of tribes) {
          await addDoc(collection(db, "tribes"), t);
      }
  }

  async createTribe(name: string, description: string) {
    if (!db) return { error: "Database not connected" };
    try {
        const bgColors = ['bg-blue-600', 'bg-green-600', 'bg-purple-600', 'bg-red-600', 'bg-orange-600'];
        const docRef = await addDoc(collection(db, "tribes"), {
            name,
            description,
            members: 1,
            avatarBg: bgColors[Math.floor(Math.random() * bgColors.length)],
            createdAt: new Date()
        });
        return { id: docRef.id, name, description };
    } catch (e) {
        return { error: "Failed to create tribe" };
    }
  }

  async sendBuddyRequest(fromUid: string, toUid: string) {
    if (!db) return;
    try {
        await addDoc(collection(db, "buddy_requests"), {
            fromUid,
            toUid,
            status: 'pending',
            timestamp: new Date()
        });
        return { success: true };
    } catch (e) {
        return { error: "Failed" };
    }
  }

  async getBuddyRequests(uid: string) {
    if (!db) return [];
    try {
        const q = query(collection(db, "buddy_requests"), where("toUid", "==", uid), where("status", "==", "pending"));
        const snapshot = await getDocs(q);
        
        // Enrich with user data
        const requests = await Promise.all(snapshot.docs.map(async (reqDoc) => {
            const reqData = reqDoc.data();
            const userDoc = await getDoc(doc(db, "users", reqData.fromUid));
            if (!userDoc.exists()) return null;
            const userData = userDoc.data();
            return {
                id: reqDoc.id,
                fromUser: {
                    id: userData.uid,
                    name: userData.displayName,
                    avatar: userData.photoURL,
                    lga: userData.lga
                },
                timestamp: reqData.timestamp.toDate()
            };
        }));
        
        return requests.filter(Boolean);
    } catch (e) {
        return [];
    }
  }
}

// Helper to access auth inside ApiService if needed, though strictly we pass User objects
import { auth } from './firebase';

export const api = new ApiService();
