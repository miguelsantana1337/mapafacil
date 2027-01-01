import { AuthCard } from "@/components/auth/auth-card";
import { resetPassword } from "@/features/auth/actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  return (
    <AuthCard
      title="Recupere seu acesso"
      subtitle="Informe o e-mail da sua conta para receber o link de redefinição de senha."
      action={resetPassword}
      mode="reset"
      error={erro}
    />
  );
}
