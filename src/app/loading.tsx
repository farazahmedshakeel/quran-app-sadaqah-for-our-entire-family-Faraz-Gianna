import { LoadingMark } from "@/components/Brand";

export default function Loading() {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      <LoadingMark />
      <span>Opening your page</span>
    </div>
  );
}
