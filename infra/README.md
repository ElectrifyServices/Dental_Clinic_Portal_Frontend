# CloudFront security headers (audit finding 3)

`cloudfront-response-headers-policy.json` is the Response Headers Policy for the portal
distribution (S3 + CloudFront). It adds HSTS, X-Frame-Options, nosniff, Referrer-Policy,
Permissions-Policy and a Content-Security-Policy.

## Apply

```
aws cloudfront create-response-headers-policy --response-headers-policy-config file://infra/cloudfront-response-headers-policy.json
```
Then attach the policy to the distribution's default cache behaviour.

## CSP rollout
1. The CSP ships as `Content-Security-Policy-Report-Only`. Use the portal for a day and check the browser console for violations.
2. Adjust `img-src` to the real S3 bucket used for X-rays / documents, and `connect-src` if the API host differs.
3. When clean, rename the header `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in the JSON and update the policy.

The CSP no longer lists any third-party host for data: barcodes are generated locally and the unused Google Translate call was removed. `fonts.googleapis.com` / `fonts.gstatic.com` remain for the Inter font used in printed consent forms.
