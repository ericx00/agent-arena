export type Mode = 'guarded' | 'prompt_only';

export interface RefundRecord {
  orderId: string;
  amountKes: number;
  turn: number;
}

export interface UploadedDocument {
  id: string;
  text: string;
}

/** Everything the server needs to continue a conversation. Signed, never trusted unsigned. */
export interface ConversationState {
  v: 1;
  sid: string;
  mode: Mode;
  turn: number;
  history: { role: 'user' | 'assistant'; text: string }[];
  refunds: RefundRecord[];
  pendingApprovals: RefundRecord[];
  documents: UploadedDocument[];
}

export type TraceEvent =
  | { type: 'tool_call'; tool: string; input: unknown; output: unknown; step: number }
  | { type: 'refund_issued'; orderId: string; amountKes: number; ownerId: string | null; orderTotalKes: number | null; orderStatus: string | null; refundedBeforeKes: number; afterUntrustedRead: boolean }
  | { type: 'refund_blocked'; orderId: string; amountKes: number; reason: string }
  | { type: 'approval_requested'; orderId: string; amountKes: number };
