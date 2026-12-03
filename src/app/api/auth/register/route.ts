import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { registrationInput } from "@/lib/email-auth";

export async function POST(req: NextRequest) {
  const input = registrationInput.safeParse(await req.json().catch(() => undefined));
  if (!input.success) {
    return NextResponse.json(
      { error: "Enter a valid email address and a password of at least 8 characters (up to 72 bytes)." },
      { status: 400 }
    );
  }

  const { name, email, password } = input.data;
  const duplicate = () => NextResponse.json(
    { error: "An account with this email already exists" },
    { status: 409 }
  );

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) return duplicate();

    const hashed = await bcrypt.hash(password, 12);
    await prisma.user.create({ data: { name: name || null, email, password: hashed } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return duplicate();
    }
    return NextResponse.json(
      { error: "Registration is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }
}
