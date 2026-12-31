import { Heading } from '@/components/shared/Shell'
import { Action } from '@/components/shared/actions'
import Copy from '@/components/shared/Copy'
export default function Referrals({ page }) {
  const u = page.data.userData
  return (
    <section>
      <Heading label="My account">Referrals</Heading>{' '}
      <div className="panel stack break-words">
        <p>{u.referralPoint || 0} referral points</p>
        {u.referralCode ? (
          <Copy value={u.referralCode} />
        ) : (
          <Action path="/GenerateReferral" data={{ name: u.name }}>
            Generate referral code
          </Action>
        )}
      </div>
    </section>
  )
}
