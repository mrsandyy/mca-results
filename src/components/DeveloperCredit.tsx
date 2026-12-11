import { DEVELOPER_INSTAGRAM, DEVELOPER_NAME, DEVELOPER_SITE } from '../credits';

export function DeveloperCredit() {
  return (
    <span className="text-caption text-quiet">
      Developed by <a className="result-action font-medium" href={`https://${DEVELOPER_SITE}`}>{DEVELOPER_NAME}</a>
      <span aria-hidden="true"> · </span>
      <a className="hover:underline" href={`https://www.instagram.com/${DEVELOPER_INSTAGRAM}/`} aria-label="MrSandy on Instagram">
        @{DEVELOPER_INSTAGRAM}
      </a>
    </span>
  );
}
