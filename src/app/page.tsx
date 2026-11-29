import { TensorPortalHome } from "@/components/tensor-portal-home";
import { getAllNotes } from "@/lib/notes";
import { INTERVIEW_QUESTIONS } from "../../content/interviews";

export default function HomePage() {
  const notes = getAllNotes();

  return (
    <TensorPortalHome
      noteCount={notes.length}
      interviewCount={INTERVIEW_QUESTIONS.length}
    />
  );
}
