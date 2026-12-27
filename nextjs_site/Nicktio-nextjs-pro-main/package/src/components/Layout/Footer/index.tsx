import Image from "next/image";
import Link from "next/link";
import VisitorCounter from "@/components/Layout/Footer/VisitorCounter";
import { reactEnzDBBrand } from "@/lib/brand";
import { dataReleaseLabel, getLocalReleaseRevision } from "@/lib/localReleaseRevision";

import { footerNavigationGroups as groups } from "@/lib/siteNavigation";

export default function Footer() {
  const localRevision = getLocalReleaseRevision();
  return (
    <footer className="reactenz-footer">
      <div className="reactenz-footer-main reactenz-container">
        <div className="reactenz-footer-brand">
          <div className="reactenz-footer-brandmark" aria-hidden="true">
            <Image src="/icon.svg" alt="" width={44} height={44} unoptimized />
          </div>
          <div>
            <strong>{reactEnzDBBrand.name}</strong>
            <p>{reactEnzDBBrand.formalName}</p>
          </div>
        </div>
        {groups.map((group) => (
          <div className="reactenz-footer-group" key={group.title}>
            <h2>{group.title}</h2>
            <div>
              {group.links.map((item) => item.href ? (
                <Link href={item.href} key={item.href}>{item.label}</Link>
              ) : (
                <span aria-disabled="true" className="reactenz-footer-disabled" key={item.label}>
                  {item.label} <small>{item.note}</small>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="reactenz-footer-meta reactenz-container">
        <span>ReactEnzDB · {dataReleaseLabel(localRevision)}</span>
        <span>LinDing Group · UESTC</span>
        <VisitorCounter />
      </div>
    </footer>
  );
}
