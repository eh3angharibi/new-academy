import { Meter, StatTile } from "@/components/charts/tiles";
import {
  AssessmentIcon,
  CertificateIcon,
  JobIcon,
  LearningIcon,
  TalentIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "@/modules/assessment-centers/kinds";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { LEARNING_HREF } from "@/modules/learning-plans/kinds";
import { PEOPLE_HREF } from "@/modules/people/constants";
import { SUCCESSION_HREF } from "@/modules/succession/kinds";
import { EXPIRING_DAYS, dashboardKpis, type KpiScope } from "../kpis";

const fa = (n: number | null) => formatNumberFa(n);
const POSTS_HREF = "/admin/positions/structure";

/** The six headline tiles; each appears only with its module's permission. */
export async function KpiRow({ scope, year }: { scope: KpiScope; year: number }) {
  const k = await dashboardKpis(scope, year);
  const y = toPersianDigits(year);
  const tiles = [
    k.people && (
      <StatTile
        key="people"
        label="افراد فعال"
        icon={UsersIcon}
        href={PEOPLE_HREF}
        value={fa(k.people.active)}
        hint={`شاغل یا در مرخصی · از ${fa(k.people.total)} پرونده‌ی فعال`}
      />
    ),
    k.posts && (
      <StatTile
        key="posts"
        label="پست‌های پرشده"
        icon={JobIcon}
        href={POSTS_HREF}
        value={k.posts.percent === null ? "—" : `${fa(k.posts.percent)}٪`}
        progress={k.posts.percent}
        hint={`${fa(k.posts.filled)} از ${fa(k.posts.capacity)} ظرفیت · ${fa(k.posts.vacantTargets)} پست هدف خالی`}
      />
    ),
    k.assessment && (
      <StatTile
        key="assessment"
        label={`ارزیابی‌شدگان ${y}`}
        icon={AssessmentIcon}
        href={AC_HREF}
        value={fa(k.assessment.finalized)}
        hint={`نتیجه‌ی نهایی‌شده · ${fa(k.assessment.activeCenters)} کانون فعال`}
      />
    ),
    k.learning && (
      <Meter
        key="learning"
        label={`سرانه‌ی آموزش ${y}`}
        icon={LearningIcon}
        href={`${LEARNING_HREF}?year=${year}`}
        metric={k.learning.perPerson}
        unit="ساعت"
        noTarget="برنامه‌ی سال تعریف نشده"
        hint={`${fa(k.learning.manHours)} نفر-ساعت تحقق‌یافته`}
      />
    ),
    k.certificates && (
      <StatTile
        key="certificates"
        label="گواهینامه‌های معتبر"
        icon={CertificateIcon}
        href={CERTS_HREF}
        value={fa(k.certificates.valid)}
        hint={
          k.certificates.expiringSoon
            ? `${fa(k.certificates.expiringSoon)} مورد تا ${fa(EXPIRING_DAYS)} روز آینده منقضی می‌شود`
            : `بدون انقضا در ${fa(EXPIRING_DAYS)} روز آینده`
        }
      />
    ),
    k.succession && (
      <StatTile
        key="succession"
        label="نیازهای جانشینی باز"
        icon={TalentIcon}
        href={SUCCESSION_HREF}
        value={fa(k.succession.open)}
        hint={`${fa(k.succession.withCandidates)} نیاز دارای نامزد`}
      />
    ),
  ].filter(Boolean);

  if (!tiles.length) return null;
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">{tiles}</div>;
}
