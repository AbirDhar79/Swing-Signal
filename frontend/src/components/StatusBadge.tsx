import { SignalStatus } from "../api/types";

const STATUS_LABEL: Record<SignalStatus, string> = {
  pending: "Pending",
  validated: "Validated",
  rejected: "Rejected",
  alerted: "Alerted",
};

export function StatusBadge({ status }: { status: SignalStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}
