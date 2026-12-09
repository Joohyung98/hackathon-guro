import { Suspense } from "react";
import { io, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

async function addPost(formData: FormData) {
  "use server";
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await prisma.post.create({ data: { title } });
  revalidatePath("/");
}

async function PostList() {
  // DB 조회는 빌드(프리렌더) 시점이 아니라 요청 시점에 실행
  await io();
  const posts = await prisma.post.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <ul className="mt-6 space-y-2">
      {posts.map((p) => (
        <li key={p.id} className="rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
          {p.title}
        </li>
      ))}
      {posts.length === 0 && <li className="text-neutral-500">아직 글이 없어요.</li>}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-bold">Hackathon Starter</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Next.js · TypeScript · Tailwind CSS · Prisma
      </p>

      <form action={addPost} className="mt-6 flex gap-2">
        <input
          name="title"
          placeholder="새 글 제목"
          className="flex-1 rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button className="rounded-md bg-black px-4 py-2 text-white dark:bg-white dark:text-black">
          추가
        </button>
      </form>

      <Suspense fallback={<p className="mt-6 text-neutral-500">불러오는 중…</p>}>
        <PostList />
      </Suspense>
    </main>
  );
}
