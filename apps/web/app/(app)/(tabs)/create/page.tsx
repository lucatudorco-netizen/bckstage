import { redirect } from "next/navigation";

/** Old Create tab: new plans start in the wizard now (Today, Calendar "+"); tools have their own tab. */
export default function CreatePage() {
  redirect("/timeline/new");
}
