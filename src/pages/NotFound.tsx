import { Link } from "react-router-dom";
import { useLang } from "../lib/i18n";

export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="panel py-20 text-center">
      <p className="font-display text-4xl text-gold-2">404</p>
      <p className="mt-2 text-muted">{t("Không tìm thấy trang.", "Page not found.")}</p>
      <Link to="/" className="mt-6 inline-block rounded-lg border border-gold/40 px-4 py-2 text-sm text-gold-2 hover:bg-gold/10">
        {t("Về trang chủ", "Back home")}
      </Link>
    </div>
  );
}
