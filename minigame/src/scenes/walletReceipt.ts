import type { WalletReceipt } from "../core/starWallet.ts";

export const WALLET_RECEIPT_WIDTH = 280;

export function walletReceiptText(receipt: WalletReceipt) {
  if (!receipt.full) return `+${receipt.credited} 存入钱包`;
  return receipt.credited ? `+${receipt.credited} 存入钱包 · 今日已满` : "今日已满";
}

export function drawWalletReceipt(ctx: CanvasRenderingContext2D, receipt: WalletReceipt,
                                  { x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#495678";
  ctx.font = "bold 21px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(walletReceiptText(receipt), x + w / 2, y + h / 2, w);
  ctx.restore();
}
