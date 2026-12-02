import numpy as np, pandas as pd, json, warnings, time
warnings.filterwarnings("ignore")
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler, OrdinalEncoder
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.metrics import roc_auc_score, average_precision_score, log_loss, brier_score_loss, precision_score, recall_score, f1_score, mean_squared_error, mean_absolute_error, confusion_matrix
from sklearn.inspection import permutation_importance
from sklearn.calibration import calibration_curve
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
R={}
df=pd.read_csv("customers.csv",parse_dates=["first_order_date"])
# engineered features
df["has_review"]=df.left_review
df["review_rating_f"]=df.review_rating.fillna(0)
df["supply_fit"]=np.exp(-((df.days_supply-45)**2)/(2*12**2))
df["aov_per_item"]=df.first_order_value/df.n_items
df["slow_delivery"]=(df.delivery_days>7).astype(int)
df["paid_discount"]=df.discount_pct*df.channel.isin(["paid_social","marketplace"])
df["organic_discount"]=df.discount_pct*(~df.channel.isin(["paid_social","marketplace"]))
df["sunscreen_season"]=((df.category=="sunscreen")&(df.first_order_date.dt.month.isin([3,4,5,6]))).astype(int)
df["pages_per_session"]=df.pages_viewed_pre/df.site_sessions_pre
cat=["channel","category","skin_type","brand_tier","region_tier"]
num=["first_order_value","n_items","discount_pct","used_coupon","sample_included","delivery_days","email_optin","app_user","days_supply","left_review","review_rating","review_sentiment","site_sessions_pre","pages_viewed_pre","gap_since_signup"]
eng=["supply_fit","aov_per_item","slow_delivery","paid_discount","organic_discount","sunscreen_season","pages_per_session"]
y="repeat_90d"
tr=df[df.first_order_date<"2025-03-01"]; va=df[(df.first_order_date>="2025-03-01")&(df.first_order_date<"2025-07-01")]; te=df[df.first_order_date>="2025-07-01"]
R["split"]={k:[int(len(d)),float(d[y].mean())] for k,d in zip(["train","val","test"],[tr,va,te])}
R["base_rate"]=float(df[y].mean())
def lin_pre(feats_num):
    return ColumnTransformer([("c",OneHotEncoder(handle_unknown="ignore"),cat),("n",Pipeline([("i",SimpleImputer(strategy="constant",fill_value=0)),("s",StandardScaler())]),feats_num)])
def tree_pre(feats_num):
    return ColumnTransformer([("c",OrdinalEncoder(handle_unknown="use_encoded_value",unknown_value=-1),cat),("n","passthrough",feats_num)])
def tree_pre_nan(feats_num):
    return tree_pre([f for f in feats_num])
def feats(use_eng): 
    n=num+(eng if use_eng else [])
    return n
def fillna(X):
    return X.fillna(-1)
def mk(name,use_eng=True,**kw):
    n=feats(use_eng)
    if name=="lr": return Pipeline([("p",lin_pre(n)),("m",LogisticRegression(max_iter=2000,**kw))]),cat+n
    if name=="dt": return Pipeline([("p",ColumnTransformer([("c",OrdinalEncoder(),cat),("n",SimpleImputer(strategy="constant",fill_value=-1),n)])),("m",DecisionTreeClassifier(random_state=0,**kw))]),cat+n
    if name=="rf": return Pipeline([("p",ColumnTransformer([("c",OrdinalEncoder(),cat),("n",SimpleImputer(strategy="constant",fill_value=-1),n)])),("m",RandomForestClassifier(random_state=0,n_jobs=1,**kw))]),cat+n
    if name=="gb": return Pipeline([("p",ColumnTransformer([("c",OrdinalEncoder(),cat),("n","passthrough",n)])),("m",HistGradientBoostingClassifier(random_state=0,categorical_features=list(range(len(cat))),**kw))]),cat+n
def ev(m,cols,d):
    p=m.predict_proba(d[cols])[:,1]
    return p
def metrics(yt,p,thr=None):
    o={"auc":roc_auc_score(yt,p),"pr_auc":average_precision_score(yt,p),"logloss":log_loss(yt,p),"brier":brier_score_loss(yt,p)}
    k=int(len(yt)*.1); idx=np.argsort(-p)[:k]
    o["prec_top10"]=float(np.mean(np.array(yt)[idx])); o["lift_top10"]=o["prec_top10"]/np.mean(yt)
    return {a:float(b) for a,b in o.items()}
# baseline
pb=np.full(len(te),tr[y].mean()); R["baseline"]=metrics(te[y],pb+np.random.default_rng(0).normal(0,1e-9,len(te)))
# tuning on validation
grids={
 "dt":[dict(max_depth=d,min_samples_leaf=l) for d in [3,5,8,12,None] for l in [20,100]],
 "lr":[dict(C=c) for c in [0.01,0.1,1,10]],
 "rf":[dict(n_estimators=250,max_depth=d,min_samples_leaf=l,max_features="sqrt") for d in [6,12,None] for l in [10,40]],
 "gb":[dict(learning_rate=lr,max_depth=d,max_iter=it,l2_regularization=1.0,min_samples_leaf=40) for lr in [0.03,0.08] for d in [3,5] for it in [150,300]],
}
best={}; tune={}
for name,g in grids.items():
    res=[]
    for kw in g:
        m,cols=mk(name,**kw); m.fit(tr[cols],tr[y]); pt=ev(m,cols,tr); pv=ev(m,cols,va)
        res.append((roc_auc_score(va[y],pv),roc_auc_score(tr[y],pt),kw))
    res.sort(key=lambda r:-r[0]); best[name]=res[0][2]; tune[name]=[(float(a),float(b),str(k)) for a,b,k in res]
    print(name,res[0])
R["tune"]=tune
# final: refit on train+val? keep train for comparability; also refit train+val for final test
trva=pd.concat([tr,va]); out={}; probs={}
for name in ["lr","dt","rf","gb"]:
    m,cols=mk(name,**best[name]); m.fit(trva[cols],trva[y]); p=ev(m,cols,te); probs[name]=p
    out[name]=metrics(te[y],p); out[name]["train_auc"]=float(roc_auc_score(trva[y],ev(m,cols,trva)))
    out[name]["params"]=str(best[name])
R["test"]=out; np.savez("probs.npz",y=te[y].values,**probs)
# bootstrap CI of AUC
rng=np.random.default_rng(1); yt=te[y].values; ci={}
bs={k:[] for k in probs}
for _ in range(300):
    i=rng.integers(0,len(yt),len(yt))
    for k in probs: bs[k].append(roc_auc_score(yt[i],probs[k][i]))
for k in bs: ci[k]=[float(np.percentile(bs[k],2.5)),float(np.percentile(bs[k],97.5))]
R["auc_ci"]=ci
dd=np.array(bs["gb"])-np.array(bs["lr"]); R["gb_minus_lr"]=[float(dd.mean()),float(np.percentile(dd,2.5)),float(np.percentile(dd,97.5))]
dd=np.array(bs["gb"])-np.array(bs["rf"]); R["gb_minus_rf"]=[float(dd.mean()),float(np.percentile(dd,2.5)),float(np.percentile(dd,97.5))]
# feature-set ablation for LR (raw vs engineered)
m,cols=mk("lr",use_eng=False,**best["lr"]); m.fit(trva[cols],trva[y]); R["lr_raw_only"]=metrics(te[y],ev(m,cols,te))
m,cols=mk("gb",use_eng=False,**best["gb"]); m.fit(trva[cols],trva[y]); R["gb_raw_only"]=metrics(te[y],ev(m,cols,te))
# random vs time split (GB)
from sklearn.model_selection import train_test_split
a,b=train_test_split(df,test_size=0.2,random_state=0,stratify=df[y])
m,cols=mk("gb",**best["gb"]); m.fit(a[cols],a[y]); R["random_split_gb_auc"]=float(roc_auc_score(b[y],ev(m,cols,b)))
# rolling-origin CV for GB and LR
folds=[("2024-11-01","2025-02-01"),("2025-02-01","2025-05-01"),("2025-05-01","2025-08-01"),("2025-08-01","2025-11-01")]
cv={"gb":[],"lr":[]}
for s,e in folds:
    t=df[df.first_order_date<pd.Timestamp(s)-pd.Timedelta(days=90)]; v=df[(df.first_order_date>=s)&(df.first_order_date<e)]
    for nm in cv:
        m,cols=mk(nm,**best[nm]); m.fit(t[cols],t[y]); cv[nm].append(float(roc_auc_score(v[y],ev(m,cols,v))))
R["rolling_cv"]=cv
# overfit curves: tree depth and GB iterations
dep=[]
for d in [2,3,5,8,12,16,None]:
    m,cols=mk("dt",max_depth=d,min_samples_leaf=5); m.fit(tr[cols],tr[y]); dep.append((str(d),float(roc_auc_score(tr[y],ev(m,cols,tr))),float(roc_auc_score(va[y],ev(m,cols,va)))))
R["dt_depth_curve"]=dep
m,cols=mk("gb",learning_rate=0.08,max_depth=5,max_iter=600,l2_regularization=0.0,min_samples_leaf=10,early_stopping=False)
m.fit(tr[cols],tr[y])
Xtr=m.named_steps["p"].transform(tr[cols]); Xva=m.named_steps["p"].transform(va[cols])
gbm=m.named_steps["m"]; itc=[];trc=[];vac=[]
for i,(a_,b_) in enumerate(zip(gbm.staged_predict_proba(Xtr),gbm.staged_predict_proba(Xva))):
    if i%25==24: itc.append(i+1); trc.append(float(roc_auc_score(tr[y],a_[:,1]))); vac.append(float(roc_auc_score(va[y],b_[:,1])))
R["gb_iter_curve"]=[itc,trc,vac]
# learning curve (LR and GB) by fraction of train
lc={}
for nm in ["lr","gb"]:
    r=[]
    for f in [.1,.25,.5,.75,1.0]:
        s=trva.sample(frac=f,random_state=0); m,cols=mk(nm,**best[nm]); m.fit(s[cols],s[y]); r.append((f,int(len(s)),float(roc_auc_score(s[y],ev(m,cols,s))),float(roc_auc_score(te[y],ev(m,cols,te)))))
    lc[nm]=r
R["learning_curve"]=lc
# calibration, threshold & business value for GB
p=probs["gb"]
fr,mp=calibration_curve(yt,p,n_bins=10,strategy="quantile"); R["calib_gb"]=[fr.tolist(),mp.tolist()]
fr,mp=calibration_curve(yt,probs["rf"],n_bins=10,strategy="quantile"); R["calib_rf"]=[fr.tolist(),mp.tolist()]
fr,mp=calibration_curve(yt,probs["lr"],n_bins=10,strategy="quantile"); R["calib_lr"]=[fr.tolist(),mp.tolist()]
thr_rows=[]
for t in [.15,.20,.25,.30,.35,.40,.50]:
    pr=(p>=t).astype(int); thr_rows.append((t,float(precision_score(yt,pr,zero_division=0)),float(recall_score(yt,pr)),float(f1_score(yt,pr)),int(pr.sum())))
R["threshold"]=thr_rows
# profit: nudge costs Rs 40, uplift assumed: nudge raises prob of repeat by 6 pts abs for non-repeaters at risk; margin per repeat order Rs 520
def profit(sel,uplift=0.06,cost=40,margin=520): return float(sel.sum()*(uplift*margin-cost)) if False else float(sel.sum()*(uplift*margin-cost))
n=len(yt); order=np.argsort(-p)
# target those with LOWEST propensity-to-repeat among non-hopeless? simple: target middle-risk band (persuadables) - compare strategies
def strat_profit(sel_mask,uplift_fn,cost=40,margin=520):
    return float(np.sum(uplift_fn(p[sel_mask])*margin-cost))
uplift=lambda q: 0.10*np.clip(1-np.abs(q-0.30)/0.30,0.0,1)  # persuadables model (assumption)
sel_all=np.ones(n,bool); sel_rand=np.random.default_rng(3).random(n)<0.30
q=np.quantile(p,[.4,.8]); sel_mid=(p>=q[0])&(p<q[1]); sel_top=p>=np.quantile(p,.8); sel_bot=p<np.quantile(p,.4)
R["profit"]={k:[int(s.sum()),strat_profit(s,uplift)] for k,s in [("all",sel_all),("random30",sel_rand),("top20_likely",sel_top),("middle40",sel_mid),("bottom40",sel_bot)]}
# permutation importance GB (test) grouped
m,cols=mk("gb",**best["gb"]); m.fit(trva[cols],trva[y])
pi=permutation_importance(m,te[cols],te[y],scoring="roc_auc",n_repeats=5,random_state=0,n_jobs=1)
imp=sorted(zip(cols,pi.importances_mean,pi.importances_std),key=lambda r:-r[1]); R["perm_imp"]=[(a,float(b),float(c)) for a,b,c in imp[:12]]
# LR odds ratios
m2,cols2=mk("lr",**best["lr"]); m2.fit(trva[cols2],trva[y])
names=m2.named_steps["p"].get_feature_names_out(); co=m2.named_steps["m"].coef_[0]
R["lr_coef"]=sorted([(str(a),float(np.exp(b))) for a,b in zip(names,co)],key=lambda r:-abs(np.log(r[1])))[:14]
# group performance (fairness/robustness) GB
grp={}
for g in ["channel","region_tier","category"]:
    for v,d in te.groupby(g):
        if d[y].nunique()>1: grp[f"{g}={v}"]=[int(len(d)),float(roc_auc_score(d[y],p[te.index.get_indexer(d.index)])),float(d[y].mean()),float(p[te.index.get_indexer(d.index)].mean())]
R["groups"]=grp
# secondary regression: days to repeat
rp=trva[trva[y]==1]; rt=te[te[y]==1]
regcols=cat+num+eng
def reg_pre(): return ColumnTransformer([("c",OneHotEncoder(handle_unknown="ignore"),cat),("n",Pipeline([("i",SimpleImputer(strategy="constant",fill_value=0)),("s",StandardScaler())]),num+eng)])
lin=Pipeline([("p",reg_pre()),("m",LinearRegression())]).fit(rp[regcols],rp.days_to_repeat)
gbr=Pipeline([("p",ColumnTransformer([("c",OrdinalEncoder(),cat),("n","passthrough",num+eng)])),("m",HistGradientBoostingRegressor(random_state=0,max_depth=3,max_iter=150,learning_rate=0.05,categorical_features=list(range(len(cat)))))]).fit(rp[regcols],rp.days_to_repeat)
dummy=rp.days_to_repeat.mean()
rm=lambda a,b: float(np.sqrt(mean_squared_error(a,b)))
R["reg"]={"n_train":int(len(rp)),"n_test":int(len(rt)),"mean_baseline_rmse":rm(rt.days_to_repeat,np.full(len(rt),dummy)),"lin_rmse":rm(rt.days_to_repeat,lin.predict(rt[regcols])),"gb_rmse":rm(rt.days_to_repeat,gbr.predict(rt[regcols])),"lin_mae":float(mean_absolute_error(rt.days_to_repeat,lin.predict(rt[regcols]))),"gb_mae":float(mean_absolute_error(rt.days_to_repeat,gbr.predict(rt[regcols]))),"mean_baseline_mae":float(mean_absolute_error(rt.days_to_repeat,np.full(len(rt),dummy)))}
# clustering
cl=df.copy()
X=cl[["first_order_value","n_items","discount_pct","delivery_days","site_sessions_pre","days_supply","sample_included","email_optin","app_user"]].copy()
Xs=StandardScaler().fit_transform(X)
sil={}; inert={}
for k in range(2,8):
    km=KMeans(n_clusters=k,n_init=5,random_state=0).fit(Xs); inert[k]=float(km.inertia_); sil[k]=float(silhouette_score(Xs,km.labels_,sample_size=6000,random_state=0))
R["kmeans"]={"sil":sil,"inertia":inert}
k=4; km=KMeans(n_clusters=k,n_init=10,random_state=0).fit(Xs); cl["seg"]=km.labels_
prof=cl.groupby("seg").agg(n=("seg","size"),value=("first_order_value","mean"),items=("n_items","mean"),disc=("discount_pct","mean"),deliv=("delivery_days","mean"),sess=("site_sessions_pre","mean"),sample=("sample_included","mean"),opt=("email_optin","mean"),app=("app_user","mean"),repeat=(y,"mean")).round(3)
R["segments"]=prof.reset_index().to_dict("records")
json.dump(R,open("metrics.json","w"),indent=1,default=float)
print(json.dumps({k:R[k] for k in ["split","base_rate","baseline","test","auc_ci","gb_minus_lr","gb_minus_rf","lr_raw_only","gb_raw_only","random_split_gb_auc","rolling_cv"]},indent=1))
