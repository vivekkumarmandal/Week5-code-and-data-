import numpy as np, pandas as pd
rng=np.random.default_rng(2026)
N=40000
start=pd.Timestamp("2024-01-01")
day=rng.integers(0,730,N)
df=pd.DataFrame({"customer_id":np.arange(N),"first_order_date":start+pd.to_timedelta(day,unit="D")})
df["channel"]=rng.choice(["organic_search","paid_social","influencer","email_referral","marketplace"],N,p=[.26,.30,.18,.12,.14])
df["category"]=rng.choice(["cleanser","serum","moisturizer","sunscreen","mask","eye_care"],N,p=[.18,.26,.22,.17,.10,.07])
df["skin_type"]=rng.choice(["oily","dry","combination","sensitive","normal"],N,p=[.22,.24,.28,.16,.10])
df["brand_tier"]=rng.choice(["mass","masstige","prestige"],N,p=[.30,.45,.25])
df["region_tier"]=rng.choice(["metro","tier2","tier3"],N,p=[.45,.35,.20])
df["first_order_value"]=np.round(np.clip(rng.lognormal(7.0,0.55,N),199,9000),0)
df["n_items"]=1+rng.poisson(0.7,N)
df["discount_pct"]=np.where(rng.random(N)<0.55,rng.choice([10,15,20,30,40],N,p=[.25,.25,.25,.15,.10]),0)
df["used_coupon"]=((df.discount_pct>0)&(rng.random(N)<.8)).astype(int)
df["sample_included"]=(rng.random(N)<.5).astype(int)
df["delivery_days"]=np.clip(rng.gamma(3,1.1,N)+np.where(df.region_tier=="tier3",2,np.where(df.region_tier=="tier2",1,0)),1,15).round(0)
df["email_optin"]=(rng.random(N)<.62).astype(int)
df["app_user"]=(rng.random(N)<.25).astype(int)
df["days_supply"]=np.select([df.category=="sunscreen",df.category=="cleanser",df.category=="serum",df.category=="moisturizer",df.category=="mask",df.category=="eye_care"],[45,60,40,50,25,35])+rng.integers(-8,9,N)
df["left_review"]=(rng.random(N)<np.where(df.sample_included==1,.22,.14)).astype(int)
raw=rng.normal(4.1,0.9,N)+0.15*(df.delivery_days<4)-0.25*(df.delivery_days>8)
df["review_rating"]=np.where(df.left_review==1,np.clip(np.round(raw),1,5),np.nan)
df["review_sentiment"]=np.where(df.left_review==1,np.clip((df.review_rating-3)/2+rng.normal(0,.25,N),-1,1),np.nan)
df["site_sessions_pre"]=rng.poisson(2.2+0.8*(df.channel=="organic_search"),N)+1
df["pages_viewed_pre"]=df.site_sessions_pre*rng.integers(2,7,N)
df["month"]=df.first_order_date.dt.month
df["gap_since_signup"]=rng.exponential(6,N).round(0)
# latent propensity
ch={"organic_search":.25,"paid_social":-.35,"influencer":-.10,"email_referral":.45,"marketplace":-.55}
cat={"cleanser":.10,"serum":.0,"moisturizer":.15,"sunscreen":.12,"mask":-.25,"eye_care":-.30}
z=-2.18+df.channel.map(ch)+df.category.map(cat)
z+=df.skin_type.map({"oily":0,"dry":.05,"combination":.0,"sensitive":-.15,"normal":.0})
z+=df.brand_tier.map({"mass":-.1,"masstige":.05,"prestige":.15})
z+=0.0005*(df.first_order_value-1000)
z+=0.25*(df.n_items>1)
z+=-0.012*df.discount_pct*(df.channel.isin(["paid_social","marketplace"])).astype(int)+0.004*df.discount_pct*(~df.channel.isin(["paid_social","marketplace"])).astype(int)
z+=0.22*df.sample_included+0.25*df.email_optin+0.35*df.app_user
z+=-0.10*np.maximum(df.delivery_days-5,0)
z+=np.where(df.left_review==1,0.45*(df.review_rating-4)*.6+0.1,0)
z+=0.12*np.log1p(df.site_sessions_pre)
z+=0.35*np.exp(-((df.days_supply-45)**2)/(2*12**2))*(df.sample_included==0)  # supply fit
z+=0.30*((df.category=="sunscreen")&(df.month.isin([3,4,5,6])))
z+=-0.25*((df.category=="sunscreen")&(df.month.isin([11,12,1])))
z+=-0.0008*(day-365)           # slow drift: newer cohorts slightly weaker
z+=rng.normal(0,.55,N)         # unobserved noise
p=1/(1+np.exp(-z))
df["repeat_90d"]=(rng.random(N)<p).astype(int)
df.drop(columns=["month"]).to_csv("customers.csv",index=False)
print(df.repeat_90d.mean(), df.shape)
dtr=np.clip(np.round(0.85*df.days_supply+rng.normal(0,12,N)-0.1*df.discount_pct*0+4*(df.delivery_days>8)),7,90)
df["days_to_repeat"]=np.where(df.repeat_90d==1,dtr,np.nan)
df.drop(columns=["month"]).to_csv("customers.csv",index=False)
