import { useRef, useState } from 'react';
import { useAuth } from './auth-context';
import { api } from './http';
import { reportReasons } from './dialog-reasons';
import { RejectRequestDialog } from './RejectRequestDialog';

export function ReportContent({
  kind,
  id,
  label,
}: {
  kind: 'trips' | 'quickies' | 'reviews';
  id: string;
  label: string;
}) {
  const { requireLogin } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reported, setReported] = useState(false);
  const title = `Report ${label}`;

  return (
    <div className="content-report">
      {reported ? (
        <span role="status">Report sent</span>
      ) : (
        <button
          type="button"
          className="text-button content-report-link"
          aria-label={title}
          aria-haspopup="dialog"
          onClick={() => requireLogin(() => dialog.current?.showModal())}
        >
          Report
        </button>
      )}
      <RejectRequestDialog
        dialog={dialog}
        title={title}
        description={`Tell Team Earth why you’re reporting this ${label}.`}
        reasons={reportReasons}
        minDetails={0}
        busyLabel="Submitting…"
        onReject={async (text) => {
          await api(`/reports/${kind}/${id}`, { body: { text } });
          setReported(true);
        }}
      />
    </div>
  );
}
