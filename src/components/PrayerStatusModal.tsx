"use client";

import { Icon, type IconName } from "./Icon";
import { Button, Modal } from "./ui";
import type { PrayerStatus } from "@/lib/types";

const OPTIONS: { value: PrayerStatus; label: string; note: string; icon: IconName }[] = [
  { value: "ontime", label: "On time", note: "Prayed within its time.", icon: "checkCircle" },
  { value: "jamaah", label: "In congregation", note: "Prayed with the congregation.", icon: "prayer" },
  { value: "missed", label: "Missed", note: "Not prayed in its time. You can make it up later.", icon: "alert" },
  { value: "qada", label: "Made up", note: "Prayed later to make up for a missed prayer.", icon: "refresh" },
];

export function PrayerStatusModal({
  open,
  prayerName,
  dateLabel,
  current,
  onSelect,
  onClose,
}: {
  open: boolean;
  prayerName: string;
  dateLabel: string;
  current: PrayerStatus | null;
  onSelect: (status: PrayerStatus | null) => void;
  onClose: () => void;
}) {
  const choose = (status: PrayerStatus | null) => {
    onSelect(status);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={`${prayerName} prayer`}>
      <p className="small muted" style={{ marginBottom: 12 }}>{dateLabel}. Choose how this prayer was prayed. You can change it at any time.</p>
      <div className="prayer-status-options">
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={current === option.value ? "prayer-status-option active" : "prayer-status-option"}
            onClick={() => choose(option.value)}
            aria-pressed={current === option.value}
          >
            <span className="prayer-status-icon"><Icon name={option.icon} size={18} /></span>
            <span className="grow">
              <strong>{option.label}</strong>
              <small>{option.note}</small>
            </span>
            {current === option.value ? <Icon name="checkCircle" size={17} /> : null}
          </button>
        ))}
      </div>
      <div className="row-wrap" style={{ marginTop: 14 }}>
        <Button variant="ghost" size="sm" icon="trash" onClick={() => choose(null)}>Clear this log</Button>
        <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
      </div>
    </Modal>
  );
}
