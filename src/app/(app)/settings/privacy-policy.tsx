import { LegalDocumentView } from "~/features/settings/components/LegalDocumentView";

export default function PrivacyPolicy() {
  return (
    <LegalDocumentView
      queryKey="privacy-policy"
      url="https://gist.githubusercontent.com/danielkrux/ebc331b3d4eef4a459a703d8afdcd71e/raw/64c2aad539a213de81970d4847ac1d9b4c647ff0/dish-it-up-privacy-policy.md"
    />
  );
}
