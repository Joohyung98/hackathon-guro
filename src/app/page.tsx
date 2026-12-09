const stack = ["Next.js", "TypeScript", "Tailwind CSS", "Prisma"];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center p-8">
      <h1 className="text-3xl font-bold">Hackathon Starter</h1>
      <p className="mt-2 text-neutral-500">해커톤 프로젝트를 여기서 시작하세요.</p>

      <ul className="mt-6 flex flex-wrap gap-2">
        {stack.map((name) => (
          <li
            key={name}
            className="rounded-full border border-neutral-300 px-3 py-1 text-sm dark:border-neutral-700"
          >
            {name}
          </li>
        ))}
      </ul>
    </main>
  );
}
