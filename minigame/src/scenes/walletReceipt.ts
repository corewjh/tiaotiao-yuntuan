import type { WalletReceipt } from "../core/starWallet.ts";

export function walletReceiptText(receipt: WalletReceipt) {
  if (!receipt.full) return `+${receipt.credited} 存入钱包`;
  return receipt.credited ? `+${receipt.credited} 存入钱包 · 今日已满` : "今日已满";
}
