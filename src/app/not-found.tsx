export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-2xl font-bold">Formulário não encontrado</h1>
        <p className="text-muted-foreground mt-2">
          Confira se o link está completo ou peça um novo link a quem enviou.
        </p>
      </div>
    </main>
  );
}
