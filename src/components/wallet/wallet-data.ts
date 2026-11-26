export type IconKey =
  | "box"
  | "bitcoin"
  | "gem"
  | "dollar"
  | "download"
  | "key"
  | "landmark";

export type Asset = {
  key: string;
  name: string;
  subtitle: string;
  share: string;
  value: string;
  holding: string;
  change: string;
  changeHighlight?: boolean;
  footerLeft: string;
  footerRight: string;
  footerRightAccent?: boolean;
  icon: IconKey;
  spark?: number[];
  progress?: number;
  featured?: boolean;
};

export type TxStatus = "settled" | "pending" | "audited";

export type Tx = {
  id: string;
  icon: IconKey;
  label: string;
  labelColor: string;
  amount: string;
  amountNote: string;
  detail: string;
  status: TxStatus;
  time?: string;
};

export type ProtocolKey = "eth" | "arb" | "momo";

export const assets: Asset[] = [
  {
    key: "vtx",
    name: "Veltrix",
    subtitle: "VTX SOVEREIGN",
    share: "45.2%",
    value: "$38,400.00",
    holding: "96,000.00 VTX",
    change: "↑ +18.2%",
    changeHighlight: true,
    footerLeft: "7D VELOCITY",
    footerRight: "● Staking APR 14.2%",
    footerRightAccent: true,
    icon: "box",
    spark: [10, 14, 12, 18, 16, 22, 20, 24, 23, 30, 34],
    featured: true,
  },
  {
    key: "btc",
    name: "Bitcoin",
    subtitle: "BTC RESERVE",
    share: "28.4%",
    value: "$24,150.20",
    holding: "0.3882 BTC",
    change: "↑ +3.9%",
    changeHighlight: true,
    footerLeft: "COLD STORAGE",
    footerRight: "Audited Layer 1",
    icon: "bitcoin",
    spark: [14, 15, 14, 16, 15, 17, 16, 18, 17, 19, 18],
  },
  {
    key: "eth",
    name: "Ethereum",
    subtitle: "ETH SMART GAS",
    share: "16.7%",
    value: "$14,210.25",
    holding: "4.281 ETH",
    change: "+1.1%",
    footerLeft: "NETWORK",
    footerRight: "Arbitrum Synced",
    icon: "gem",
    spark: [16, 17, 16, 18, 17, 18, 17, 19, 18, 19, 18],
  },
  {
    key: "usdt",
    name: "USDT Vault",
    subtitle: "FIAT STABLE",
    share: "9.7%",
    value: "$8,160.00",
    holding: "8,160.00 USDT",
    change: "1:1 Peg",
    footerLeft: "OFF-RAMP READY",
    footerRight: "SEPA / GH₵ Rails",
    footerRightAccent: true,
    icon: "dollar",
    progress: 0.82,
  },
];

export const protocols: Record<
  ProtocolKey,
  { label: string; address: string; note: string }
> = {
  eth: {
    label: "Ethereum L1",
    address: "0x7F83a9C2e4D6b8A0c1F3e5D7b9A2c4E6f8D0b1a3",
    note: "Minimum deposit: 0.005 ETH. Requires 12 block confirmations.",
  },
  arb: {
    label: "Arbitrum",
    address: "0xA1c9D4e7B0f26a8C3b5E1d9F7a2c4b6D8e0F3a5C",
    note: "Minimum deposit: 0.002 ETH. Finality in ~1 minute on Arbitrum One.",
  },
  momo: {
    label: "GH₵ Mobile",
    address: "MOMO-VTX-8194-0247",
    note: "Minimum deposit: GH₵ 50.00. Credited after mobile money confirmation.",
  },
};

export const initialTransactions: Tx[] = [
  {
    id: "tx1",
    icon: "download",
    label: "VERIFIED MOBILE WITHDRAWAL",
    labelColor: "red",
    amount: "GH₵ 2,500.00",
    amountNote: "($184.50 USD)",
    detail: "Target: MTN MoMo (024•••••86) • Instant Gateway",
    status: "settled",
    time: "• 2 mins ago",
  },
  {
    id: "tx2",
    icon: "key",
    label: "AWAITING 1 MULTI-SIG APPROVAL",
    labelColor: "red",
    amount: "$12,500.00",
    amountNote: "(USDC Liquidity Seed)",
    detail: "Signers: 2 of 4 Confirmed (Vance, Liang) • Remaining: Ledger Vault Key",
    status: "pending",
  },
  {
    id: "tx3",
    icon: "landmark",
    label: "SEPA INSTITUTIONAL DIRECT",
    labelColor: "muted",
    amount: "€4,800.00",
    amountNote: "($5,220.10 USD)",
    detail: "Recipient: Vance Advisory GmbH • IBAN DE89...4012",
    status: "audited",
    time: "Today at 10:41 AM",
  },
];

export const footerColumns: { title: string; links: string[] }[] = [
  { title: "PRODUCTS", links: ["Web Wallet", "Vault Protocol", "Live Bridge", "API Engine"] },
  { title: "SECURITY", links: ["Audits & Proofs", "Multi-Sig Specs", "Bug Bounty", "Sovereignty FAQ"] },
  { title: "LEGAL", links: ["Privacy Policy", "Terms of Custody", "Regulatory Notes", "Disclosures"] },
  { title: "COMMUNITY", links: ["Developer Hub", "Governance", "Discord Channel", "Protocol Status"] },
];
