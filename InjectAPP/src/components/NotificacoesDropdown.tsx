"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Bell,
  Package,
  Calendar,
  AlertTriangle,
  Check,
  CheckCheck,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  useNotificacoes,
  useMarcarComoLida,
  useMarcarTodasComoLidas,
} from "@/hooks/useNotificacoes";
import { Notificacao, TipoNotificacao } from "@/types";
import { cn } from "@/lib/utils";

const tipoConfig: Record<
  TipoNotificacao,
  { icon: typeof Bell; color: string; bgColor: string }
> = {
  alerta_estoque: {
    icon: Package,
    color: "text-amber-600",
    bgColor: "bg-amber-50",
  },
  lote_vencendo: {
    icon: AlertTriangle,
    color: "text-rose-600",
    bgColor: "bg-rose-50",
  },
  agendamento_proximo: {
    icon: Calendar,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  sistema: {
    icon: Bell,
    color: "text-slate-600",
    bgColor: "bg-slate-50",
  },
};

export function NotificacoesDropdown() {
  const [open, setOpen] = useState(false);
  const { notificacoes, naoLidas, isLoading, atualizarLidasLocal, atualizarTodasLidasLocal } = useNotificacoes();
  const marcarComoLida = useMarcarComoLida();
  const marcarTodasComoLidas = useMarcarTodasComoLidas();

  const handleNotificacaoClick = (notificacao: Notificacao) => {
    if (!notificacao.lida) {
      marcarComoLida.mutate(notificacao.id);
      atualizarLidasLocal(notificacao.id);
    }
    if (notificacao.link) {
      setOpen(false);
    }
  };

  const handleMarcarTodas = () => {
    const idsNaoLidas = notificacoes.filter(n => !n.lida).map(n => n.id);
    marcarTodasComoLidas.mutate(idsNaoLidas);
    atualizarTodasLidasLocal(idsNaoLidas);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-2xl border border-white/60 bg-white/80 text-slate-600 shadow-sm backdrop-blur"
          aria-label="Notificações"
        >
          <Bell className="h-4 w-4" />
          {naoLidas > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                {naoLidas > 9 ? "9+" : naoLidas}
              </span>
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-80 p-0 bg-white border shadow-lg"
        align="end"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h3 className="font-semibold text-slate-900">Notificações</h3>
            {naoLidas > 0 && (
              <p className="text-xs text-slate-500">
                {naoLidas} não {naoLidas === 1 ? "lida" : "lidas"}
              </p>
            )}
          </div>
          {naoLidas > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-slate-500 hover:text-slate-900"
              onClick={handleMarcarTodas}
              disabled={marcarTodasComoLidas.isPending}
            >
              {marcarTodasComoLidas.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <>
                  <CheckCheck className="mr-1 h-3 w-3" />
                  Marcar todas
                </>
              )}
            </Button>
          )}
        </div>

        {/* Lista de notificações */}
        <ScrollArea className="h-80">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : notificacoes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-500">
              <Bell className="mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium">Nenhuma notificação</p>
              <p className="text-xs">Você está em dia!</p>
            </div>
          ) : (
            <div className="divide-y">
              {notificacoes.slice(0, 20).map((notificacao) => {
                const config = tipoConfig[notificacao.tipo];
                const Icon = config.icon;
                const createdAt =
                  notificacao.createdAt?.toDate?.() ||
                  new Date(notificacao.createdAt);

                const content = (
                  <div
                    className={cn(
                      "flex gap-3 px-4 py-3 transition-colors cursor-pointer",
                      notificacao.lida
                        ? "bg-white hover:bg-slate-50"
                        : "bg-blue-50/50 hover:bg-blue-50"
                    )}
                    onClick={() => handleNotificacaoClick(notificacao)}
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        config.bgColor
                      )}
                    >
                      <Icon className={cn("h-4 w-4", config.color)} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "text-sm",
                            notificacao.lida
                              ? "text-slate-600"
                              : "font-medium text-slate-900"
                          )}
                        >
                          {notificacao.titulo}
                        </p>
                        {!notificacao.lida && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500 mt-1.5" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {notificacao.mensagem}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {format(createdAt, "dd MMM, HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                );

                return notificacao.link ? (
                  <Link key={notificacao.id} href={notificacao.link}>
                    {content}
                  </Link>
                ) : (
                  <div key={notificacao.id}>{content}</div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {notificacoes.length > 0 && (
          <div className="border-t px-4 py-2">
            <p className="text-center text-xs text-slate-400">
              Mostrando até 20 notificações
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
