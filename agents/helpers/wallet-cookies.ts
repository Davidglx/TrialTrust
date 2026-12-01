import type { Request, Response } from 'express';
export abstract class WalletCookieHelpers {
  public static readonly sessionCookie = 'tt_wallet_session';
  public static readonly challengeCookie = 'tt_wallet_challenge';
  public static readCookie(request: Request, name: string): string | undefined {
    return request.headers.cookie
      ?.split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith(`${name}=`))
      ?.slice(name.length + 1);
  }
  public static setWalletCookie(
    response: Response,
    name: string,
    value: string,
    lifetime: number,
    secure: boolean,
  ) {
    response.cookie(name, value, {
      httpOnly: true,
      sameSite: 'strict',
      secure,
      path: '/api',
      maxAge: lifetime,
    });
  }
}
