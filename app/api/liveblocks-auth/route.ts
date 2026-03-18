import { liveblocks } from "@/lib/liveblocks";
import { getUserColor } from "@/lib/utils";

export async function POST(request: Request) {
  const user = {
    id: 'demo-user',
    info: {
      id: 'demo-user',
      name: 'Demo User',
      email: 'demo@example.com',
      avatar: '',
      color: getUserColor('demo-user'),
    }
  }

  // Identify the user and return the result
  const { status, body } = await liveblocks.identifyUser(
    {
      userId: user.info.email,
      groupIds: [],
    },
    { userInfo: user.info },
  );

  return new Response(body, { status });
}