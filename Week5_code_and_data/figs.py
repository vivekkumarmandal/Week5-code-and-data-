import json,numpy as np,matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve
R=json.load(open("metrics.json")); P=np.load("probs.npz"); y=P["y"]
plt.rcParams.update({"font.family":"DejaVu Sans","font.size":10,"axes.spines.top":False,"axes.spines.right":False})
C={"lr":"#1F4E79","dt":"#9AA5B1","rf":"#C97B63","gb":"#2E8B7A"}
N={"lr":"Logistic regression","dt":"Decision tree","rf":"Random forest","gb":"Gradient boosting"}
# fig1 AUC with CI + PR AUC
fig,ax=plt.subplots(1,2,figsize=(9,3.6))
ks=["lr","gb","rf","dt"]
a=[R["test"][k]["auc"] for k in ks]; lo=[a[i]-R["auc_ci"][k][0] for i,k in enumerate(ks)]; hi=[R["auc_ci"][k][1]-a[i] for i,k in enumerate(ks)]
ax[0].barh([N[k] for k in ks][::-1],a[::-1],xerr=[lo[::-1],hi[::-1]],color=[C[k] for k in ks][::-1],capsize=3)
ax[0].axvline(0.5,color="grey",ls="--",lw=1); ax[0].set_xlim(0.45,0.72); ax[0].set_title("ROC-AUC on test set (95% bootstrap CI)",fontsize=10)
for i,v in enumerate(a[::-1]): ax[0].text(0.455,i,f"{v:.3f}",va="center",color="white",fontsize=9,fontweight="bold")
b=[R["test"][k]["pr_auc"] for k in ks]
ax[1].barh([N[k] for k in ks][::-1],b[::-1],color=[C[k] for k in ks][::-1])
ax[1].axvline(R["split"]["test"][1],color="grey",ls="--",lw=1); ax[1].set_xlabel("dashed line = no-skill rate (0.199)",fontsize=8)
ax[1].set_title("PR-AUC on test set",fontsize=10); ax[1].set_yticklabels([])
for i,v in enumerate(b[::-1]): ax[1].text(v+.004,i,f"{v:.3f}",va="center",fontsize=9)
ax[1].set_xlim(0,0.42)
plt.tight_layout(); plt.savefig("fig1_models.png",dpi=200); plt.close()
# fig2 overfit
fig,ax=plt.subplots(1,2,figsize=(9,3.6))
d=R["dt_depth_curve"]; x=range(len(d))
ax[0].plot(x,[r[1] for r in d],marker="o",color="#C97B63",label="Train AUC"); ax[0].plot(x,[r[2] for r in d],marker="o",color="#1F4E79",label="Validation AUC")
ax[0].set_xticks(list(x)); ax[0].set_xticklabels([r[0] for r in d]); ax[0].set_xlabel("Max tree depth"); ax[0].set_title("Decision tree: the gap opens with depth",fontsize=10); ax[0].legend(frameon=False); ax[0].set_ylabel("ROC-AUC")
it,tr,va=R["gb_iter_curve"]
ax[1].plot(it,tr,color="#C97B63",label="Train AUC"); ax[1].plot(it,va,color="#1F4E79",label="Validation AUC")
best=int(np.argmax(va)); ax[1].axvline(it[best],color="grey",ls="--",lw=1); ax[1].text(it[best]+10,0.74,f"best ≈ {it[best]} trees",fontsize=8,color="grey")
ax[1].set_xlabel("Boosting iterations (unregularised, depth 5)"); ax[1].set_title("Boosting without early stopping",fontsize=10); ax[1].legend(frameon=False)
plt.tight_layout(); plt.savefig("fig2_overfit.png",dpi=200); plt.close()
# fig3 calibration + decile lift
fig,ax=plt.subplots(1,2,figsize=(9,3.6))
for k in ["lr","gb"]:
    fr,mp=R["calib_"+k]; ax[0].plot(mp,fr,marker="o",color=C[k],label=N[k])
ax[0].plot([0,.6],[0,.6],color="grey",ls="--",lw=1,label="Perfect calibration")
ax[0].set_xlabel("Mean predicted probability"); ax[0].set_ylabel("Observed repeat rate"); ax[0].set_title("Calibration on the test period",fontsize=10); ax[0].legend(frameon=False,fontsize=8)
p=P["lr"]; o=np.argsort(-p); dec=np.array_split(o,10); rates=[y[d].mean() for d in dec]
ax[1].bar(range(1,11),rates,color="#1F4E79"); ax[1].axhline(y.mean(),color="grey",ls="--",lw=1); ax[1].text(7.2,y.mean()+.01,"average 19.9%",fontsize=8,color="grey")
ax[1].set_xlabel("Propensity decile (1 = highest predicted)"); ax[1].set_ylabel("Observed repeat rate"); ax[1].set_title("Decile chart, logistic regression",fontsize=10)
plt.tight_layout(); plt.savefig("fig3_calib_lift.png",dpi=200); plt.close()
json.dump({"deciles":[float(r) for r in rates]},open("deciles.json","w"))
# fig4 importance
fig,ax=plt.subplots(figsize=(6.5,3.6))
imp=R["perm_imp"][:10][::-1]
ax.barh([r[0] for r in imp],[r[1] for r in imp],xerr=[r[2] for r in imp],color="#2E8B7A",capsize=2)
ax.set_xlabel("Drop in test AUC when the feature is shuffled"); ax.set_title("Permutation importance, gradient boosting",fontsize=10)
plt.tight_layout(); plt.savefig("fig4_importance.png",dpi=200); plt.close()
# fig5 workflow
fig,ax=plt.subplots(figsize=(9,2.6)); ax.axis("off")
steps=["Cleaned\ncustomer table","Time-based\nsplit","Baseline +\n4 candidates","Tune on\nvalidation","Rolling-origin\nCV","Locked test\n+ bootstrap","Calibrate,\nthreshold, act"]
for i,s in enumerate(steps):
    x=i*1.0
    ax.add_patch(plt.Rectangle((x,0.2),0.82,0.6,fc="#E8EEF4" if i not in(5,) else "#D6EBE6",ec="#1F4E79",lw=1))
    ax.text(x+0.41,0.5,s,ha="center",va="center",fontsize=8)
    if i<len(steps)-1: ax.annotate("",xy=(x+1.0,0.5),xytext=(x+0.82,0.5),arrowprops=dict(arrowstyle="->",color="#1F4E79"))
ax.set_xlim(-0.1,7); ax.set_ylim(0,1)
plt.savefig("fig5_workflow.png",dpi=200,bbox_inches="tight"); plt.close()
print(rates)
