import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil Pengajar | Chal Quranic",
  description: "Profil dan portofolio pengajar les privat Al-Qur'an Chal Quranic bersama Ustadzah Chaldea Kautsarini.",
};

export default function ProfilPengajarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
