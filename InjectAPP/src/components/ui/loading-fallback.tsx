/**
 * Componente de fallback para lazy loading
 * Mostra loading enquanto componente pesado está sendo carregado
 */

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingFallbackProps {
  className?: string;
  message?: string;
}

export function LoadingFallback({ className, message = "Carregando..." }: LoadingFallbackProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 py-12", className)}>
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

/**
 * Fallback compacto para componentes inline
 */
export function InlineLoadingFallback() {
  return (
    <div className="flex items-center justify-center gap-2 py-4">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      <span className="text-sm text-muted-foreground">Carregando componente...</span>
    </div>
  );
}

/**
 * Fallback para diálogos/modais
 */
export function DialogLoadingFallback() {
  return (
    <div className="flex min-h-[300px] items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
        <p className="mt-4 text-sm text-muted-foreground">Preparando formulário...</p>
      </div>
    </div>
  );
}
