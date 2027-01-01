export default function VerificationCode({disabled}){
  return <label className="code-field">
    Verification code
    <input name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
      required pattern="[0-9]{6}" placeholder="000000" title="Enter all six digits"
      disabled={disabled} onInput={e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)}}/>
  </label>
}
