export function IncidentsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Incidencias</h1>
          <p className="text-muted-foreground">Gestion de incidencias del sistema</p>
        </div>
      </div>
      <div className="rounded-lg border p-8 text-center text-muted-foreground">
        Cargando incidencias...
      </div>
    </div>
  );
}
