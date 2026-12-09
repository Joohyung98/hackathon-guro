import { prisma } from "../src/lib/prisma";

async function main() {
  await prisma.post.create({
    data: { title: "Hello Hackathon", content: "Next.js + Prisma 세팅 완료 🎉" },
  });
}

main().finally(() => prisma.$disconnect());
