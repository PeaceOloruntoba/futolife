import Link from "next/link";
import Image from "next/image";
import { SiteFrame } from "@/components/site-frame";
import styles from "./landing.module.css";

export default function Home() {
  return (
    <SiteFrame variant="landing">
      <main className={styles.landing}>
        <section className={styles.hero} aria-label="Welcome to FUTO Life">
          <Image
            className={styles.campusScene}
            src="/futo-campus-entrance.png"
            alt="A view of the Federal University of Technology, Owerri entrance"
            width={1923}
            height={920}
            loading="eager"
            fetchPriority="high"
          />
          <div className={styles.heroStudents} aria-hidden="true">
            <span className={styles.heroFemale}>
              <Image src="/futo-hero-female-body.png" alt="" width={103} height={241} />
              <Image src="/futo-hero-female-head.png" alt="" width={67} height={62} />
            </span>
            <span className={styles.heroMale}>
              <Image src="/futo-hero-male-body.png" alt="" width={85} height={189} />
              <Image src="/futo-hero-male-head.png" alt="" width={65} height={54} />
            </span>
          </div>
          <div className={styles.heroContent}>
            <h1>
              Your campus.
              <br />
              Your people.
              <br />
              Your story.
            </h1>
            <div className={styles.heroPitch}>
              <p>
                Explore FUTO, find the places that matter, and meet the people
                who make campus feel like home.
              </p>
              <div className={styles.actions}>
                <Link className={styles.primaryAction} href="/explore">
                  Explore the Campus
                </Link>
                <Link className={styles.secondaryAction} href="/community">
                  Visit the Community
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section className={styles.features} aria-label="FUTO Life features">
          <article className={styles.featureWay}>
            <Image
              className={styles.featureIcon}
              src="/way-icon.png"
              alt=""
              aria-hidden="true"
              width={37}
              height={74}
            />
            <div>
              <h2>Find your way</h2>
              <p>
                Discover halls, departments, food spots and the places that
                make FUTO yours.
              </p>
            </div>
          </article>
          <article className={styles.featurePeople}>
            <Image
              className={styles.featureIcon}
              src="/people-icon.png"
              alt=""
              aria-hidden="true"
              width={90}
              height={60}
            />
            <div>
              <h2>Find your people</h2>
              <p>
                Connect with friends, share campus moments and start
                conversations.
              </p>
            </div>
          </article>
          <article className={styles.featureHome}>
            <Image
              className={styles.featureIcon}
              src="/home-icon.png"
              alt=""
              aria-hidden="true"
              width={75}
              height={63}
            />
            <div>
              <h2>Feel at home</h2>
              <p>
                A campus experience designed to help freshers settle in and
                explore with confidence.
              </p>
            </div>
          </article>
        </section>
        <section className={styles.callToAction}>
          <div className={`${styles.ctaStudent} ${styles.ctaMale}`} aria-hidden="true">
            <Image src="/futo-cta-male-body.png" alt="" width={402} height={386} />
            <Image src="/futo-cta-male-head.png" alt="" width={154} height={192} />
          </div>
          <div className={styles.ctaCopy}>
            <span>The campus is waiting</span>
            <h2>Come explore FUTO.</h2>
            <p>Find your place. Find your people. Make FUTO yours.</p>
            <Link className={styles.primaryAction} href="/explore">
              Enter Campus
            </Link>
          </div>
          <div className={`${styles.ctaStudent} ${styles.ctaFemale}`} aria-hidden="true">
            <Image src="/futo-cta-female-body.png" alt="" width={272} height={367} />
            <Image src="/futo-cta-female-head.png" alt="" width={181} height={202} />
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
