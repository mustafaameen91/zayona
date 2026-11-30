import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmployeeForm } from "../EmployeeForm";

export const metadata: Metadata = { title: "موظف جديد" };

export default function NewEmployeePage() {
  return (
    <>
      <PageHeader title="موظف جديد" />
      <EmployeeForm />
    </>
  );
}
