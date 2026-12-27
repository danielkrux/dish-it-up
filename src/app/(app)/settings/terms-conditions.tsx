import { LegalDocumentView } from "~/features/settings/components/LegalDocumentView";

export default function TermsConditions() {
  return (
    <LegalDocumentView
      queryKey="terms-conditions"
      url="https://gist.githubusercontent.com/danielkrux/2835898ee8431ab1b71f54e96f901a1d/raw/e4b8c0963b8e274e97c8cf78ca3b8cd0a1c0aed7/dish-it-up-terms-conditions.md"
    />
  );
}
