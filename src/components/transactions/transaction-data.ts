export type TxCategory = "deposits" | "withdrawals" | "swaps" | "momo" | "staking";

export type TxRow = {
  id: string;
  type: string;
  typeDetail: string;
  typeIcon: string;
  typeIconTone: "primary" | "secondary" | "accent";
  hash: string;
  hashShort: string;
  assetLabel: string;
  assetTone: "primary" | "secondary" | "neutral";
  assetSymbol: string;
  amount: string;
  amountUnit: string;
  amountDirection: "in" | "out" | "neutral";
  status: "verified" | "completed" | "pending";
  statusLabel: string;
  timestampLabel: string;
  isoDate: string;
  categories: TxCategory[];
  inspector: {
    amount: string;
    type: string;
    asset: string;
    recipient: string;
    fee: string;
    time: string;
    proof: string;
    status: string;
  };
};

export const transactions: TxRow[] = [
  {
    id: "tx1",
    type: "MOMO Withdrawal",
    typeDetail: "To Telco Gateway",
    typeIcon: "south_east",
    typeIconTone: "secondary",
    hash: "0x7f9a8831bca09214bfdd930",
    hashShort: "0x7f9a...8831",
    assetLabel: "MoMo Cedis",
    assetTone: "secondary",
    assetSymbol: "GH?",
    amount: "-2,500.00",
    amountUnit: "GHS",
    amountDirection: "out",
    status: "verified",
    statusLabel: "Verified",
    timestampLabel: "Today, 14:32",
    isoDate: "2026-11-24T14:32:09Z",
    categories: ["withdrawals", "momo"],
    inspector: { amount: "-GH? 2,500.00", type: "MOMO Payout", asset: "GHS (Mobile Money)", recipient: "MTN MoMo: 024*****06", fee: "$0.42 (12 Gwei)", time: "Today, 14:32:09 UTC", proof: "0x892a014bc9123feaa09142bfae01924bbceee981240", status: "Verified withdrawal" },
  },
  {
    id: "tx2",
    type: "Decentralized Swap",
    typeDetail: "USDT to WETH",
    typeIcon: "swap_horiz",
    typeIconTone: "primary",
    hash: "0x34bce910fffa819238dd",
    hashShort: "0x34bc...e910",
    assetLabel: "Tether",
    assetTone: "primary",
    assetSymbol: "USDT",
    amount: "15,000.00",
    amountUnit: "USDT",
    amountDirection: "neutral",
    status: "completed",
    statusLabel: "Completed",
    timestampLabel: "Today, 12:11",
    isoDate: "2026-11-24T12:11:45Z",
    categories: ["swaps"],
    inspector: { amount: "Swap: 15,000 USDT ? 5.84 ETH", type: "Uniswap v3 Swap", asset: "USDT / ETH", recipient: "Veltrix Token Router", fee: "$4.18 (21 Gwei)", time: "Today, 12:11:45 UTC", proof: "0x64aa901c2be1223400ddee43", status: "Completed" },
  },
  {
    id: "tx3",
    type: "BTC Vault Sweep",
    typeDetail: "From Hardware Ledger",
    typeIcon: "north_west",
    typeIconTone: "primary",
    hash: "0x89ee45227189bafe9012",
    hashShort: "0x89ee...4522",
    assetLabel: "Bitcoin",
    assetTone: "neutral",
    assetSymbol: "BTC",
    amount: "+1.4500",
    amountUnit: "BTC",
    amountDirection: "in",
    status: "completed",
    statusLabel: "Completed",
    timestampLabel: "Yesterday",
    isoDate: "2026-11-23T19:40:12Z",
    categories: ["deposits"],
    inspector: { amount: "+1.45000000 BTC", type: "Vault Sweep Inbound", asset: "BTC (Bitcoin Native)", recipient: "Vault Custody Cold #01", fee: "$1.20 (SegWit native)", time: "Yesterday, 19:40:12 UTC", proof: "0xee149ab001cbf5563914a511", status: "Completed" },
  },
  {
    id: "tx4",
    type: "VTX Staking Yield",
    typeDetail: "Validator Epoch #119",
    typeIcon: "token",
    typeIconTone: "accent",
    hash: "0x52ffaa90bb8214300",
    hashShort: "0x52ff...aa90",
    assetLabel: "Governance",
    assetTone: "primary",
    assetSymbol: "VTX",
    amount: "+4,250.00",
    amountUnit: "VTX",
    amountDirection: "in",
    status: "completed",
    statusLabel: "Completed",
    timestampLabel: "Oct 24",
    isoDate: "2026-10-24T00:00:04Z",
    categories: ["deposits", "staking"],
    inspector: { amount: "+4,250.00 VTX", type: "Epoch Reward Accrual", asset: "VTX (Native Staking)", recipient: "Staking Pool Delegator", fee: "$0.02 (Arbitrum L2)", time: "Oct 24, 00:00:04 UTC", proof: "0xcc99432f7a909181774bca88", status: "Completed" },
  },
  {
    id: "tx5",
    type: "Institutional Disbursal",
    typeDetail: "Approval: 2 of 3",
    typeIcon: "pending_actions",
    typeIconTone: "accent",
    hash: "0x11ee7201aa99014bc",
    hashShort: "0x11ee...7201",
    assetLabel: "USD Coin",
    assetTone: "neutral",
    assetSymbol: "USDC",
    amount: "-8,500.00",
    amountUnit: "USDC",
    amountDirection: "out",
    status: "pending",
    statusLabel: "Pending (2/3)",
    timestampLabel: "Oct 23",
    isoDate: "2026-10-23T18:22:11Z",
    categories: ["withdrawals"],
    inspector: { amount: "-8,500.00 USDC", type: "Multi-Sig Treasury Request", asset: "USDC (ERC-20)", recipient: "0x994821aF78c18F", fee: "Estimated $3.50", time: "Oct 23, 18:22:11 UTC", proof: "Awaiting 3rd cryptographic key", status: "Pending Quorum" },
  },
  {
    id: "tx6",
    type: "Base L2 Deposit",
    typeDetail: "From Arbitrage Bot",
    typeIcon: "arrow_downward",
    typeIconTone: "primary",
    hash: "0x62aa891901cce112",
    hashShort: "0x62aa...8919",
    assetLabel: "Ether",
    assetTone: "neutral",
    assetSymbol: "ETH",
    amount: "+12.0000",
    amountUnit: "ETH",
    amountDirection: "in",
    status: "completed",
    statusLabel: "Completed",
    timestampLabel: "Oct 22",
    isoDate: "2026-10-22T09:14:02Z",
    categories: ["deposits"],
    inspector: { amount: "+12.0000 ETH", type: "Direct Smart Contract Inflow", asset: "ETH (Ethereum)", recipient: "Primary Settlement Pool", fee: "$2.15 (Base L2)", time: "Oct 22, 09:14:02 UTC", proof: "0x44bb192ef9482bcf", status: "Completed" },
  },
  {
    id: "tx7",
    type: "Mobile Money OTC",
    typeDetail: "Merchant Payout",
    typeIcon: "send_to_mobile",
    typeIconTone: "secondary",
    hash: "0x40bc2180ffbb883",
    hashShort: "0x40bc...2180",
    assetLabel: "Voda Cash",
    assetTone: "secondary",
    assetSymbol: "GH?",
    amount: "-6,400.00",
    amountUnit: "GHS",
    amountDirection: "out",
    status: "verified",
    statusLabel: "Verified",
    timestampLabel: "Oct 21",
    isoDate: "2026-10-21T16:55:30Z",
    categories: ["withdrawals", "momo"],
    inspector: { amount: "-GH? 6,400.00", type: "MOMO Liquidity Disbursal", asset: "GHS (Mobile Money)", recipient: "Vodafone Cash: 050*****19", fee: "$0.60 (OTC Gateway)", time: "Oct 21, 16:55:30 UTC", proof: "0x99aa03bbfd881923", status: "Verified withdrawal" },
  },
];
