# App Setup Instructions (Clerk + Liveblocks)

This guide explains (1) how to run the app right now without auth, and (2) how to fully restore Clerk authentication + Liveblocks collaboration later.

## 0) What you need installed

1. Node.js (LTS recommended)
2. `pnpm`

You already have the app running with `pnpm dev` (see your terminal).

## 1) “No auth yet” mode (current state)

Right now the project is configured to avoid Clerk + Liveblocks being required during development:

- `middleware.ts` is a no-op middleware (so Clerk isn’t initialized).
- Clerk sign-in/sign-up pages are commented out.
- Pages/components use a hardcoded demo user (`demo@example.com`).
- `lib/liveblocks.ts` falls back to a mock if you do not have a valid Liveblocks secret key.

### What will work

- You can load the UI shell (home page renders).

### What may not work

- Creating documents / opening a document room likely won’t work because Liveblocks methods may throw in mock mode.

If you only want to “see the app”, you can keep it like this until you get the keys.

## 2) Full setup (enable Clerk + Liveblocks for real)

### A) Get Clerk credentials

1. Go to the Clerk dashboard: https://dashboard.clerk.com
2. Navigate to `API keys` (API keys page).
3. Copy:
   - **Publishable key** (must be safe to expose to the browser)
   - **Secret key** (keep private)
4. Ensure your **Clerk app URLs / sign-in & sign-up paths** match:
   - sign-in: `/sign-in`
   - sign-up: `/sign-up`

### B) Get Liveblocks credentials

1. Go to Liveblocks dashboard: https://liveblocks.io/dashboard
2. Open `API keys`
3. Copy the **Liveblocks secret key**
   - Your secret key must start with `sk_`
   - Example format: `sk_dev_...`

### C) Create the environment file

In the project root (`D:\Projects\livedocs`), create a file named:

- `.env.local`

Put the following inside (replace values with what you copied):

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=YOUR_CLERK_PUBLISHABLE_KEY
CLERK_SECRET_KEY=YOUR_CLERK_SECRET_KEY
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Liveblocks
NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY=YOUR_LIVEBLOCKS_PUBLIC_KEY
LIVEBLOCKS_SECRET_KEY=sk_dev_or_sk_prod_YOUR_SECRET_KEY
```

Notes:
- `LIVEBLOCKS_SECRET_KEY` is the one required by `lib/liveblocks.ts`.
- `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY` is included because many Liveblocks examples use it (even if your current code path may not read it directly).

### D) Restore the commented Clerk code (important)

Right now, several files were changed to “disable auth”. For full real auth, you must revert those demo changes and re-enable Clerk.

Restore these files to use Clerk again:

#### 1) `middleware.ts`

Replace the current no-op middleware with the Clerk middleware:

```ts
import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
```

#### 2) `app/layout.tsx`

Re-add the `ClerkProvider` wrapper.

You should have these imports at the top:

```ts
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
```

And wrap the `<html>/<body>` with `ClerkProvider` like this:

```tsx
return (
  <ClerkProvider
    appearance={{
      baseTheme: dark,
      variables: {
        colorPrimary: "#3371FF",
        fontSize: "16px",
      },
    }}
  >
    <html lang="en" suppressHydrationWarning>
      <body className={cn("min-h-screen font-sans antialiased", fontSans.variable)}>
        <Provider>{children}</Provider>
      </body>
    </html>
  </ClerkProvider>
);
```

#### 3) `app/Provider.tsx`

Restore `useUser()` and pass the real clerk email into `getDocumentUsers`.

The important bits are:

- Import `useUser`:
  - `import { useUser } from '@clerk/nextjs';`
- Use it:
  - `const { user: clerkUser } = useUser();`
- In `resolveMentionSuggestions`, replace the hardcoded email with:
  - `currentUser: clerkUser?.emailAddresses[0].emailAddress!`

#### 4) `app/(root)/page.tsx`

Restore `currentUser()` and remove the hardcoded demo user.

Important logic:
- `const clerkUser = await currentUser();`
- If no user: `redirect('/sign-in')`
- Use `clerkUser.id` and `clerkUser.emailAddresses[0].emailAddress` for document listing and button actions

#### 5) `app/(root)/documents/[id]/page.tsx`

Restore:
- `const clerkUser = await currentUser();`
- redirect when missing
- set `userId: clerkUser.emailAddresses[0].emailAddress`
- determine `currentUserType` using that email

#### 6) `app/api/liveblocks-auth/route.ts`

Restore Clerk usage so Liveblocks identity is created for the signed-in user:
- import and use `currentUser` from `@clerk/nextjs/server`
- redirect to `/sign-in` if missing
- use clerk user’s email + profile in the returned `identifyUser` payload

#### 7) `lib/actions/user.actions.ts`

Restore the Clerk-backed `getClerkUsers()` implementation:
- it should call `clerkClient.users.getUserList(...)`
- map results into `{ id, name, email, avatar }`

#### 8) `app/(auth)/sign-in/[[...sign-in]]/page.tsx`

Uncomment the Clerk `SignIn` component:
- `import { SignIn } from '@clerk/nextjs'`
- render `<SignIn />`

#### 9) `app/(auth)/sign-up/[[...sign-up]]/page.tsx`

Uncomment the Clerk `SignUp` component:
- `import { SignUp } from '@clerk/nextjs'`
- render `<SignUp />`

### E) Restore `lib/liveblocks.ts` (remove mock)

Right now your `lib/liveblocks.ts` conditionally uses a mock.

For the real app, restore it to always require a valid Liveblocks secret key:

```ts
import { Liveblocks } from "@liveblocks/node";

export const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY as string,
});
```

### F) Restart the dev server

1. Stop your current `pnpm dev`
2. Start again:

```powershell
pnpm dev
```

3. Open the app in your browser (Next default is usually `http://localhost:3000`).

## 3) Common errors (quick fixes)

1. **Clerk error: Missing publishableKey**
   - Check `.env.local` has `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - Ensure middleware is enabled again (Clerk will initialize at middleware time)

2. **Liveblocks error: Secret key must start with `sk_`**
   - Check `.env.local` has a real `LIVEBLOCKS_SECRET_KEY` from Liveblocks dashboard

3. **Document page redirects to `/`**
   - Usually means Liveblocks `getRoom()` fails or the signed-in user doesn’t have access

## Appendix: Exact Restore Snippets (copy/paste)

Use this section to restore the original “real auth” implementation for Clerk + Liveblocks.

### `middleware.ts`

```ts
import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
```

### `app/layout.tsx`

```tsx
import { Inter as FontSans } from "next/font/google"

import { cn } from "@/lib/utils"
import './globals.css'
import { Metadata } from "next"
import { ClerkProvider } from "@clerk/nextjs"
import { dark } from "@clerk/themes"
import Provider from "./Provider"

const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
})

export const metadata: Metadata = {
  title: 'LiveDocs',
  description: 'Your go-to collaborative editor',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: { 
          colorPrimary: "#3371FF" ,
          fontSize: '16px'
        },
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <body
          className={cn(
            "min-h-screen font-sans antialiased",
            fontSans.variable
          )}
        >
          <Provider>
            {children}
          </Provider>
        </body>
      </html>
    </ClerkProvider>
  )
}
```

### `app/Provider.tsx`

```tsx
'use client';

import Loader from '@/components/Loader';
import { getClerkUsers, getDocumentUsers } from '@/lib/actions/user.actions';
import { useUser } from '@clerk/nextjs';
import { ClientSideSuspense, LiveblocksProvider } from '@liveblocks/react/suspense';
import { ReactNode } from 'react';

const Provider = ({ children }: { children: ReactNode}) => {
  const { user: clerkUser } = useUser();

  return (
    <LiveblocksProvider 
      authEndpoint="/api/liveblocks-auth"
      resolveUsers={async ({ userIds }) => {
        const users = await getClerkUsers({ userIds});

        return users;
      }}
      resolveMentionSuggestions={async ({ text, roomId }) => {
        const roomUsers = await getDocumentUsers({
          roomId,
          currentUser: clerkUser?.emailAddresses[0].emailAddress!,
          text,
        })

        return roomUsers;
      }}
    >
      <ClientSideSuspense fallback={<Loader />}>
        {children}
      </ClientSideSuspense>
    </LiveblocksProvider>
  )
}

export default Provider
```

### `app/(root)/page.tsx`

```tsx
import AddDocumentBtn from '@/components/AddDocumentBtn';
import { DeleteModal } from '@/components/DeleteModal';
import Header from '@/components/Header'
import Notifications from '@/components/Notifications';
import { Button } from '@/components/ui/button'
import { getDocuments } from '@/lib/actions/room.actions';
import { dateConverter } from '@/lib/utils';
import { SignedIn, UserButton } from '@clerk/nextjs'
import { currentUser } from '@clerk/nextjs/server';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';

const Home = async () => {
  const clerkUser = await currentUser();
  if(!clerkUser) redirect('/sign-in');

  const roomDocuments = await getDocuments(clerkUser.emailAddresses[0].emailAddress);

  return (
    <main className="home-container">
      <Header className="sticky left-0 top-0">
        <div className="flex items-center gap-2 lg:gap-4">
          <Notifications />
          <SignedIn>
            <UserButton />
          </SignedIn>
        </div>
      </Header>

      {roomDocuments.data.length > 0 ? (
        <div className="document-list-container">
          <div className="document-list-title">
            <h3 className="text-28-semibold">All documents</h3>
            <AddDocumentBtn 
              userId={clerkUser.id}
              email={clerkUser.emailAddresses[0].emailAddress}
            />
          </div>
          <ul className="document-ul">
            {roomDocuments.data.map(({ id, metadata, createdAt }: any) => (
              <li key={id} className="document-list-item">
                <Link href={`/documents/${id}`} className="flex flex-1 items-center gap-4">
                  <div className="hidden rounded-md bg-dark-500 p-2 sm:block">
                    <Image 
                      src="/assets/icons/doc.svg"
                      alt="file"
                      width={40}
                      height={40}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="line-clamp-1 text-lg">{metadata.title}</p>
                    <p className="text-sm font-light text-blue-100">Created about {dateConverter(createdAt)}</p>
                  </div>
                </Link>
                <DeleteModal roomId={id} />
              </li>
            ))}
          </ul>
        </div>
      ): (
        <div className="document-list-empty">
          <Image 
            src="/assets/icons/doc.svg"
            alt="Document"
            width={40}
            height={40}
            className="mx-auto"
          />

          <AddDocumentBtn 
            userId={clerkUser.id}
            email={clerkUser.emailAddresses[0].emailAddress}
          />
        </div>
      )}
    </main>
  )
}

export default Home
```

### `app/(root)/documents/[id]/page.tsx`

```tsx
import CollaborativeRoom from "@/components/CollaborativeRoom"
import { getDocument } from "@/lib/actions/room.actions";
import { getClerkUsers } from "@/lib/actions/user.actions";
import { currentUser } from "@clerk/nextjs/server"
import { redirect } from "next/navigation";

const Document = async ({ params: { id } }: SearchParamProps) => {
  const clerkUser = await currentUser();
  if(!clerkUser) redirect('/sign-in');

  const room = await getDocument({
    roomId: id,
    userId: clerkUser.emailAddresses[0].emailAddress,
  });

  if(!room) redirect('/');

  const userIds = Object.keys(room.usersAccesses);
  const users = await getClerkUsers({ userIds });

  const usersData = users.map((user: User) => ({
    ...user,
    userType: room.usersAccesses[user.email]?.includes('room:write')
      ? 'editor'
      : 'viewer'
  }))

  const currentUserType = room.usersAccesses[clerkUser.emailAddresses[0].emailAddress]?.includes('room:write') ? 'editor' : 'viewer';

  return (
    <main className="flex w-full flex-col items-center">
      <CollaborativeRoom 
        roomId={id}
        roomMetadata={room.metadata}
        users={usersData}
        currentUserType={currentUserType}
      />
    </main>
  )
}

export default Document
```

### `app/api/liveblocks-auth/route.ts`

```ts
import { liveblocks } from "@/lib/liveblocks";
import { getUserColor } from "@/lib/utils";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export async function POST(request: Request) {
  const clerkUser = await currentUser();

  if(!clerkUser) redirect('/sign-in');

  const { id, firstName, lastName, emailAddresses, imageUrl } = clerkUser;

  // Get the current user from your database
  const user = {
    id,
    info: {
      id,
      name: `${firstName} ${lastName}`,
      email: emailAddresses[0].emailAddress,
      avatar: imageUrl,
      color: getUserColor(id),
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
```

### `lib/actions/user.actions.ts`

```ts
'use server';

import { clerkClient } from "@clerk/nextjs/server";
import { parseStringify } from "../utils";
import { liveblocks } from "../liveblocks";

export const getClerkUsers = async ({ userIds }: { userIds: string[]}) => {
  try {
    const { data } = await clerkClient.users.getUserList({
      emailAddress: userIds,
    });

    const users = data.map((user) => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.emailAddresses[0].emailAddress,
      avatar: user.imageUrl,
    }));

    const sortedUsers = userIds.map((email) => users.find((user) => user.email === email));

    return parseStringify(sortedUsers);
  } catch (error) {
    console.log(`Error fetching users: ${error}`);
  }
}

export const getDocumentUsers = async ({ roomId, currentUser, text }: { roomId: string, currentUser: string, text: string }) => {
  try {
    const room = await liveblocks.getRoom(roomId);

    const users = Object.keys(room.usersAccesses).filter((email) => email !== currentUser);

    if(text.length) {
      const lowerCaseText = text.toLowerCase();

      const filteredUsers = users.filter((email: string) => email.toLowerCase().includes(lowerCaseText))

      return parseStringify(filteredUsers);
    }

    return parseStringify(users);
  } catch (error) {
    console.log(`Error fetching document users: ${error}`);
  }
}
```

### `lib/liveblocks.ts`

```ts
import { Liveblocks } from "@liveblocks/node";

export const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY as string,
});
```


