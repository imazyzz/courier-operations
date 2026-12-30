import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-sm">
        <p className="text-lg font-bold">Courier Operations</p>
        <h1 className="mt-8 text-2xl font-bold tracking-tight">Entrar</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          Use o e-mail e a senha que o admin cadastrou para você.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
