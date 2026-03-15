// Generated: 2026-03-14 15:00
import { NextRequest, NextResponse } from 'next/server';
import { createHmac } from 'crypto';

const SECRET = process.env.CAPTCHA_SECRET || 'richway-news-captcha-2026';
const TTL_MS = 5 * 60 * 1000; // 5 minutes

function sign(payload: string): string {
  return createHmac('sha256', SECRET).update(payload).digest('hex');
}

/** GET /api/ai-captcha — generate a math challenge */
export async function GET() {
  const ops = ['+', '-', '×'] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a: number, b: number, answer: number;

  if (op === '+') {
    a = Math.floor(Math.random() * 20) + 1;
    b = Math.floor(Math.random() * 20) + 1;
    answer = a + b;
  } else if (op === '-') {
    a = Math.floor(Math.random() * 20) + 10;
    b = Math.floor(Math.random() * 10) + 1;
    answer = a - b;
  } else {
    a = Math.floor(Math.random() * 9) + 2;
    b = Math.floor(Math.random() * 9) + 2;
    answer = a * b;
  }

  const challenge = `${a} ${op} ${b} = ?`;
  const exp = Date.now() + TTL_MS;
  const payload = `${answer}:${exp}`;
  const token = `${Buffer.from(payload).toString('base64')}.${sign(payload)}`;

  return NextResponse.json({ challenge, token });
}

/** POST /api/ai-captcha — verify user's answer */
export async function POST(req: NextRequest) {
  try {
    const { token, answer } = await req.json();
    if (!token || answer === undefined) {
      return NextResponse.json({ ok: false, error: '参数缺失' }, { status: 400 });
    }

    const [b64, sig] = token.split('.');
    if (!b64 || !sig) return NextResponse.json({ ok: false, error: '无效验证码' });

    const payload = Buffer.from(b64, 'base64').toString();
    if (sign(payload) !== sig) return NextResponse.json({ ok: false, error: '验证码已失效' });

    const [correctAnswer, expStr] = payload.split(':');
    if (Date.now() > Number(expStr)) {
      return NextResponse.json({ ok: false, error: '验证码已过期，请重新获取' });
    }

    if (String(answer).trim() !== correctAnswer) {
      return NextResponse.json({ ok: false, error: '答案错误，请重试' });
    }

    // Issue a one-time pass token (valid 2 minutes)
    const passExp = Date.now() + 2 * 60 * 1000;
    const passPayload = `pass:${passExp}`;
    const passToken = `${Buffer.from(passPayload).toString('base64')}.${sign(passPayload)}`;
    return NextResponse.json({ ok: true, pass_token: passToken });

  } catch {
    return NextResponse.json({ ok: false, error: '服务器错误' }, { status: 500 });
  }
}

/** Utility: verify a pass token (used by ai-summary route) */
export function verifyPassToken(token: string): boolean {
  try {
    const [b64, sig] = token.split('.');
    if (!b64 || !sig) return false;
    const payload = Buffer.from(b64, 'base64').toString();
    if (sign(payload) !== sig) return false;
    const [prefix, expStr] = payload.split(':');
    if (prefix !== 'pass') return false;
    return Date.now() <= Number(expStr);
  } catch {
    return false;
  }
}
