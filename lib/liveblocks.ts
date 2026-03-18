import { Liveblocks } from "@liveblocks/node";

let liveblocksInstance: any;

// If you have a real Liveblocks secret key, use it.
// Otherwise, fall back to a lightweight mock so the app can run without Liveblocks configured.
if (process.env.LIVEBLOCKS_SECRET_KEY?.startsWith("sk_")) {
  liveblocksInstance = new Liveblocks({
    secret: process.env.LIVEBLOCKS_SECRET_KEY as string,
  });
} else {
  liveblocksInstance = {
    // Minimal mocks for the methods used in the app
    async identifyUser() {
      return { status: 200, body: "{}" };
    },
    async getRooms() {
      return { data: [] };
    },
    async getRoom() {
      // No rooms available when Liveblocks is disabled
      throw new Error("Liveblocks is disabled (no secret key configured).");
    },
    async createRoom() {
      throw new Error("Liveblocks is disabled (no secret key configured).");
    },
    async updateRoom() {
      throw new Error("Liveblocks is disabled (no secret key configured).");
    },
    async deleteRoom() {
      throw new Error("Liveblocks is disabled (no secret key configured).");
    },
    async triggerInboxNotification() {
      throw new Error("Liveblocks is disabled (no secret key configured).");
    },
  };
}

export const liveblocks = liveblocksInstance;