import { WHATSAPP_CONFIG } from "@/lib/constants";
import { MessageCircle } from "lucide-react";
import React from "react";

interface WhatsAppLinkProps {
  message?: string;
  className?: string;
  children?: React.ReactNode;
}

export function WhatsAppLink({ message, className, children }: WhatsAppLinkProps) {
  return (
    <a 
      href={WHATSAPP_CONFIG.getLink(message)} 
      target="_blank" 
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 ${className || "text-green-600 hover:text-green-700 font-medium transition-colors"}`}
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span>{children || WHATSAPP_CONFIG.DISPLAY_NUMBER}</span>
    </a>
  );
}
