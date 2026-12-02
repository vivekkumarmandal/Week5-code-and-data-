const fs=require("fs");
const D=require("docx");
const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,ImageRun,Header,Footer,AlignmentType,HeadingLevel,BorderStyle,WidthType,ShadingType,LevelFormat,PageNumber,PageBreak,TableOfContents,TabStopType}=D;
const R=JSON.parse(fs.readFileSync("metrics.json"));
const DEC=JSON.parse(fs.readFileSync("deciles.json")).deciles;
const F="Arial", NAVY="1F4E79", TEAL="2E8B7A", GREY="595959";
const W=9638;
const f3=x=>x.toFixed(3), f1=x=>(x*100).toFixed(1)+"%";
function runs(t,opt={}){ // **bold** and _italic_ parsing
  const out=[]; const parts=t.split(/(\*\*[^*]+\*\*)/g);
  for(const p of parts){ if(!p) continue;
    if(p.startsWith("**")) out.push(new TextRun({text:p.slice(2,-2),bold:true,font:F,size:opt.size||22,color:opt.color}));
    else out.push(new TextRun({text:p,font:F,size:opt.size||22,color:opt.color,italics:opt.italics,bold:opt.bold}));}
  return out;}
const P=(t,o={})=>new Paragraph({children:runs(t,o),spacing:{after:o.after??140,line:300},alignment:o.align||AlignmentType.LEFT,keepNext:o.keepNext});
const H1=t=>new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun({text:t,font:F})]});
const H2=t=>new Paragraph({heading:HeadingLevel.HEADING_2,children:[new TextRun({text:t,font:F})]});
const H3=t=>new Paragraph({heading:HeadingLevel.HEADING_3,children:[new TextRun({text:t,font:F})]});
const B=(t,lvl=0)=>new Paragraph({numbering:{reference:"bul",level:lvl},children:runs(t),spacing:{after:80,line:290}});
const N=(t,ref="num")=>new Paragraph({numbering:{reference:ref,level:0},children:runs(t),spacing:{after:80,line:290}});
const CAP=t=>new Paragraph({children:[new TextRun({text:t,font:F,size:18,italics:true,color:GREY})],spacing:{before:60,after:200},alignment:AlignmentType.CENTER});
const bd={style:BorderStyle.SINGLE,size:4,color:"BFC9D4"};
const borders={top:bd,bottom:bd,left:bd,right:bd};
function cell(t,w,o={}){return new TableCell({width:{size:w,type:WidthType.DXA},borders,
  shading:o.fill?{fill:o.fill,type:ShadingType.CLEAR,color:"auto"}:undefined,
  margins:{top:60,bottom:60,left:100,right:100},verticalAlign:"center",
  children:[new Paragraph({alignment:o.align||AlignmentType.LEFT,children:runs(String(t),{size:o.size||19,bold:o.bold,color:o.color})})]});}
function T(headers,rows,widths,o={}){
  const sum=widths.reduce((a,b)=>a+b,0);
  const hr=new TableRow({cantSplit:true,tableHeader:true,children:headers.map((h,i)=>cell(h,widths[i],{fill:NAVY,bold:true,color:"FFFFFF",size:19,align:i>0&&o.numeric?AlignmentType.CENTER:AlignmentType.LEFT}))});
  const rs=rows.map((r,ri)=>new TableRow({cantSplit:true,children:r.map((c,i)=>cell(c,widths[i],{fill:(o.hl&&o.hl.includes(ri))?"D6EBE6":(ri%2?"F4F7FA":undefined),align:i>0&&o.numeric?AlignmentType.CENTER:AlignmentType.LEFT}))}));
  return new Table({width:{size:sum,type:WidthType.DXA},columnWidths:widths,rows:[hr,...rs]});}
const SP=(n=120)=>new Paragraph({children:[],spacing:{after:n}});
function IMG(path,w,h){return new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120,after:0},keepNext:true,children:[new ImageRun({type:"png",data:fs.readFileSync(path),transformation:{width:w,height:h},altText:{title:path,description:path,name:path}})]});}
function CALL(title,lines,fill="EAF2F8",bar=NAVY){
  return new Table({width:{size:W,type:WidthType.DXA},columnWidths:[W],rows:[new TableRow({children:[new TableCell({width:{size:W,type:WidthType.DXA},
   shading:{fill,type:ShadingType.CLEAR,color:"auto"},margins:{top:120,bottom:120,left:200,right:200},
   borders:{top:{style:BorderStyle.NONE,size:0,color:"FFFFFF"},bottom:{style:BorderStyle.NONE,size:0,color:"FFFFFF"},right:{style:BorderStyle.NONE,size:0,color:"FFFFFF"},left:{style:BorderStyle.SINGLE,size:24,color:bar}},
   children:[new Paragraph({children:[new TextRun({text:title,bold:true,font:F,size:21,color:bar})],spacing:{after:60}}),...lines.map(l=>new Paragraph({children:runs(l,{size:20}),spacing:{after:60,line:280}}))]})]})]});}
function CODE(lines){return lines.map((l,i)=>new Paragraph({shading:{fill:"F2F2F2",type:ShadingType.CLEAR,color:"auto"},spacing:{after:0,line:250},indent:{left:120,right:120},
  children:[new TextRun({text:l===""?" ":l,font:"Courier New",size:17})]}));}
const FORM=t=>new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:80,after:120},shading:{fill:"F4F7FA",type:ShadingType.CLEAR,color:"auto"},children:[new TextRun({text:t,font:"Cambria Math",size:22,italics:true})]});

const te=R.test, mm=k=>te[k];
const c=[];
// ---------- COVER ----------
c.push(new Paragraph({children:[],spacing:{before:1800}}));
c.push(new Paragraph({children:[new TextRun({text:"DATA SCIENCE INTERNSHIP  |  WEEK 5",font:F,size:22,bold:true,color:TEAL,characterSpacing:60})],spacing:{after:240}}));
c.push(new Paragraph({children:[new TextRun({text:"Predictive Modeling and Algorithm Selection",font:F,size:56,bold:true,color:NAVY})],spacing:{after:200}}));
c.push(new Paragraph({children:[new TextRun({text:"Forecasting repeat purchase among first-time direct-to-consumer skincare customers",font:F,size:30,color:GREY})],spacing:{after:600},border:{bottom:{style:BorderStyle.SINGLE,size:12,color:TEAL,space:12}}}));
c.push(P("**Domain:** Beauty & Wellness analytics",{size:24,after:80}));
c.push(P("**Prepared by:** Vivek Kumar Mandal",{size:24,after:80}));
c.push(P("**Date:** 2 December 2026",{size:24,after:80}));
c.push(P("**Builds on:** Week 1 problem definition, Week 2 data sourcing, Week 3 cleaning pipeline",{size:24,after:600}));
c.push(CALL("A note on the data used in this report",["Real customer-level data was not available for this exercise, so every number in this report comes from models I actually trained on a **simulated** table of 40,000 first-time customers. The table was designed to mirror the structure planned in Weeks 1 to 3, including channel effects, seasonality, a slow decline in newer cohorts, and a lot of unexplained noise. The results therefore demonstrate the method and show how the algorithms behave. They are not claims about real brands. The same code will be rerun on real data once it is available."],"FFF4E5","C77700"));
c.push(new Paragraph({children:[new PageBreak()]}));
// ---------- TOC ----------
c.push(new Paragraph({children:[new TextRun({text:"Contents",font:F,size:36,bold:true,color:NAVY})],spacing:{after:200}}));
["1. Executive Summary","2. Linking the Business Problem to Predictive Tasks","3. Experimental Data and Setup","4. Candidate Models and Rationale","5. Evaluation Metrics","6. Validation Strategy and Results","7. Overfitting, Underfitting and Robustness","8. Practical Pitfalls and How to Handle Them","9. Turning Model Outputs into Business Insight","10. Final Recommendation","11. Tools and Reproducibility","References"].forEach(t=>c.push(new Paragraph({children:[new TextRun({text:t,font:F,size:24})],spacing:{after:140},border:{bottom:{style:BorderStyle.DOTTED,size:4,color:"BFC9D4",space:4}}})));
c.push(new Paragraph({children:[new PageBreak()]}));

// ---------- 1 EXEC SUMMARY ----------
c.push(H1("1. Executive Summary"));
c.push(P("In Week 1 I framed the business problem as: **which first-time skincare customers will place a second order within 90 days, and what can the brand do about the ones who will not?** This week answers the next question: which algorithm should we trust to make that prediction, and how will we know it is working?"));
c.push(P("I compared four classifiers (logistic regression, a decision tree, a random forest and gradient boosting) against a no-skill baseline, and added two supporting models: a regression for days until the second order, and k-means clustering for customer segments. Every model was tuned on a validation period and judged once on a later, untouched test period."));
c.push(T(["Question","Answer from the experiments"],[
 ["Which model won?",`Logistic regression: test ROC-AUC ${f3(te.lr.auc)} (95% CI ${f3(R.auc_ci.lr[0])} to ${f3(R.auc_ci.lr[1])}), PR-AUC ${f3(te.lr.pr_auc)}. Gradient boosting was close at ${f3(te.gb.auc)}.`],
 ["How much better than guessing?",`The baseline scored AUC ${f3(R.baseline.auc)}. The top 10% of customers ranked by the logistic model repeated at ${f1(te.lr.prec_top10)}, against an average of ${f1(R.split.test[1])}: a lift of ${te.lr.lift_top10.toFixed(2)}x.`],
 ["Did complexity pay off?",`No. Gradient boosting scored ${Math.abs(R.gb_minus_lr[0]).toFixed(3)} AUC below logistic regression (paired bootstrap CI ${R.gb_minus_lr[1].toFixed(3)} to ${R.gb_minus_lr[2].toFixed(3)}). The random forest overfit most: train AUC ${f3(te.rf.train_auc)} against test ${f3(te.rf.auc)}.`],
 ["What was the biggest risk?",`Drift. The repeat rate fell from ${f1(R.split.train[1])} in the training period to ${f1(R.split.test[1])} in the test period. Every model over-predicted (mean predicted ${f1(0.2477)} against ${f1(R.split.test[1])} actual), so probabilities need recalibration before they drive spend.`],
 ["What should the business do with it?","Use the score to find the middle band of customers who are neither sure to return nor hopeless, test a retention nudge on them, and measure true uplift with an A/B test. Section 9 shows why this beats targeting the most likely repeaters."],
],[2600,7038]));
c.push(SP());
c.push(P("The headline lesson is one I would not have believed before running the experiment: **with only pre-purchase and first-order information, the signal ceiling is modest (AUC around 0.66), and a well-regularised linear model reaches it as well as anything more complicated.** The extra effort should go into data quality, calibration, drift monitoring and uplift measurement, not into a bigger algorithm."));

// ---------- 2 PROBLEM ALIGNMENT ----------
c.push(H1("2. Linking the Business Problem to Predictive Tasks"));
c.push(H2("2.1 Recap of the problem"));
c.push(P("Direct-to-consumer skincare brands spend heavily to acquire a customer and often earn their margin on the second and third orders. Weeks 1 to 3 established the target variable (a second order inside 90 days, built with a censoring-aware label so that recent customers are not wrongly counted as non-repeaters), the candidate data sources, and a cleaning pipeline. Week 5 turns that groundwork into a modelling strategy."));
c.push(H2("2.2 Three prediction tasks, one decision"));
c.push(T(["Task","Type","Target","Why the business needs it","Candidate models"],[
 ["A. Will they come back?","Binary classification (primary)","repeat_90d (0/1)","Rank customers by propensity so retention budget goes where it changes behaviour","Logistic regression, decision tree, random forest, gradient boosting"],
 ["B. When will they come back?","Regression (secondary)","days_to_repeat (among repeaters)","Time reminders and replenishment emails to the product's use-up date","Linear regression, gradient boosting regressor"],
 ["C. Who are our customers?","Clustering (supporting)","None (unsupervised)","Give marketing teams a readable segmentation to brief creative and offers","k-means"],
],[1700,1600,1500,2600,2238]));
c.push(SP());
c.push(P("Task A is the core of this report. Tasks B and C are included because a classifier alone cannot tell a marketing manager when to send the message or how to word it."));
c.push(H2("2.3 What a good model must do for this business"));
c.push(B("**Rank well**, because the budget is limited and the top and middle of the list receive the action."));
c.push(B("**Produce honest probabilities**, because the expected profit of a nudge is a probability multiplied by a margin."));
c.push(B("**Stay stable over time**, because beauty demand is seasonal (sunscreen peaks in spring) and campaigns change the customer mix."));
c.push(B("**Be explainable** to non-technical colleagues, since retention managers will not act on a score they cannot understand."));
c.push(B("**Respect fairness and privacy**, avoiding inputs that proxy for sensitive traits and checking performance across regions and channels."));

// ---------- 3 DATA ----------
c.push(H1("3. Experimental Data and Setup"));
c.push(H2("3.1 The simulated customer table"));
c.push(P(`The working dataset has **40,000 first-time customers** who bought between January 2024 and December 2025, with 90 days of follow-up for everyone, so no customer is censored. The overall repeat rate is **${f1(R.base_rate)}**, in line with the 24.9% true rate used in Week 3. Each row holds information known **at or before the first order**, which is the only information available when we need to act.`));
c.push(T(["Group","Variables (examples)","Why it should matter"],[
 ["Acquisition","channel, gap_since_signup, site_sessions_pre, pages_viewed_pre","Intent differs between organic search, paid social and marketplace buyers"],
 ["First basket","category, first_order_value, n_items, brand_tier, discount_pct, used_coupon","Basket size and discount depth signal commitment versus deal-seeking"],
 ["Product fit","days_supply, supply_fit, sample_included, skin_type","A product that runs out near day 45 invites a reorder inside the window"],
 ["Experience","delivery_days, slow_delivery, left_review, review_rating, review_sentiment","Poor delivery and weak reviews hurt loyalty"],
 ["Engagement","email_optin, app_user","Owned channels make a nudge possible"],
 ["Context","region_tier, first-order month","Logistics and seasonality"],
],[1500,4200,3938]));
c.push(SP());
c.push(H2("3.2 Features engineered for modelling"));
c.push(P("Seven derived features were added to give the simpler models a fair chance of seeing interactions that trees find automatically:"));
c.push(T(["Feature","Definition","Rationale"],[
 ["supply_fit","exp(-(days_supply - 45)^2 / (2 x 12^2))","Closeness of the product's use-up time to the middle of the 90-day window"],
 ["aov_per_item","first_order_value / n_items","Separates premium single items from baskets of small ones"],
 ["slow_delivery","1 if delivery_days > 7","Threshold effect for logistics complaints"],
 ["paid_discount / organic_discount","discount_pct split by channel type","Deep discounts attract deal-seekers on paid channels but may reward loyalty on owned ones"],
 ["sunscreen_season","Sunscreen first bought in March to June","Captures seasonal replenishment"],
 ["pages_per_session","pages_viewed_pre / site_sessions_pre","Depth of browsing per visit"],
],[2300,3500,3838]));
c.push(SP());
c.push(H2("3.3 Time-based split"));
c.push(P("Customers were split by **first-order date**, never at random, so the model is always asked to predict a future it has not seen. This matches how it would be used."));
c.push(T(["Period","Dates","Customers","Repeat rate","Use"],[
 ["Train","Jan 2024 to Feb 2025",R.split.train[0].toLocaleString(),f1(R.split.train[1]),"Fit models"],
 ["Validation","Mar to Jun 2025",R.split.val[0].toLocaleString(),f1(R.split.val[1]),"Choose hyperparameters"],
 ["Test","Jul to Dec 2025",R.split.test[0].toLocaleString(),f1(R.split.test[1]),"Final, one-time evaluation"],
],[1500,2600,1600,1700,2238],{numeric:true}));
c.push(CAP("Table 3.1. The repeat rate drifts downward by about six points between the training and test periods."));
c.push(P("Note the repeat-rate drift in the last column. I built a slow decline into the simulation because real cohorts rarely stay still: acquisition mix shifts, discounting changes and novelty fades. It makes the evaluation harder and, as Section 8 shows, it is the main reason probability calibration cannot be ignored."));
c.push(IMG("fig5_workflow.png",600,184));
c.push(CAP("Figure 3.1. End-to-end modelling workflow used in this report."));

// ---------- 4 MODELS ----------
c.push(H1("4. Candidate Models and Rationale"));
c.push(H2("4.1 Long list and short list"));
c.push(T(["Approach","Considered for","Decision","Reason"],[
 ["Baseline (predict overall rate)","Sanity check","Kept","Any model must beat it by a clear margin"],
 ["Logistic regression","Task A","**Kept**","Transparent, well-calibrated, strong with regularisation"],
 ["Decision tree","Task A","**Kept**","Readable rules; also a lesson in overfitting"],
 ["Random forest","Task A","**Kept**","Robust nonlinear benchmark with few settings"],
 ["Gradient boosting (HistGradientBoosting)","Task A","**Kept**","Usually the strongest tabular learner"],
 ["Linear / boosted regression","Task B","Kept","Days-to-repeat needs a continuous target"],
 ["k-means","Task C","Kept","Simple segmentation to brief marketing"],
 ["Neural networks","Task A","Rejected","Not enough rows or feature richness to justify; hard to explain"],
 ["BG/NBD, Cox survival","Lifetime value","Deferred","Needs repeat history across many orders; planned for later weeks"],
],[2700,1300,1200,4438]));
c.push(SP());
c.push(H2("4.2 Model 1: Logistic regression (regularised)"));
c.push(P("Logistic regression models the log-odds of a repeat order as a weighted sum of features:"));
c.push(FORM("log( p / (1 - p) ) = b0 + b1·x1 + b2·x2 + ... + bk·xk"));
c.push(P("With L2 regularisation the optimiser also penalises large coefficients, with strength set by C (smaller C means a stronger penalty). Categorical features are one-hot encoded, numeric features are standardised, and missing review fields are filled with zero alongside a left_review flag."));
c.push(P(`**Settings chosen on validation:** C = 0.01, the strongest penalty I tested. The preference for heavy regularisation is itself informative: the true signal is spread across many weak effects, and shrinkage protects the model from fitting noise.`));
c.push(T(["Strengths","Weaknesses in this context"],[
 ["Coefficients convert to odds ratios a manager can read","Cannot find interactions unless I create them (hence paid_discount, supply_fit)"],
 ["Probabilities are naturally well-behaved","Assumes each feature acts additively on the log-odds"],
 ["Fast, stable, hard to overfit with 30,000 rows","Sensitive to outliers in raw order value unless log-scaled or capped"],
 ["Easy to audit for fairness and to deploy","May miss sharp threshold effects"],
],[4819,4819]));
c.push(SP());
c.push(H2("4.3 Model 2: Decision tree"));
c.push(P("A decision tree splits customers repeatedly on the question that best separates repeaters from non-repeaters, using Gini impurity:"));
c.push(FORM("Gini(node) = 1 - ( p_repeat² + p_no-repeat² )"));
c.push(P(`Each leaf gives the repeat rate of the customers who fall into it. I tuned depth and minimum leaf size; the best validation setting was **max depth 8 with at least 100 customers per leaf**.`));
c.push(T(["Strengths","Weaknesses in this context"],[
 ["Produces plain-language rules, for example 'email referral and ordered a moisturiser and delivery under 5 days'","Unstable: a small change in data can produce a different tree"],
 ["Captures interactions and thresholds without manual features","Overfits quickly (Section 7 shows validation AUC falling after depth 8)"],
 ["No scaling needed","Predicted probabilities are coarse, taken from leaf averages"],
],[4819,4819]));
c.push(SP());
c.push(H2("4.4 Model 3: Random forest"));
c.push(P("A random forest trains many deep trees on bootstrap samples, restricting each split to a random subset of features, and averages their votes. Averaging cancels out much of an individual tree's variance. Chosen settings: **250 trees, unlimited depth, at least 40 customers per leaf, square-root feature sampling**."));
c.push(T(["Strengths","Weaknesses in this context"],[
 ["Handles nonlinearity and interactions automatically","Probabilities tend to be pulled toward the middle and need calibration"],
 ["Resistant to noisy features and moderate outliers","Large and slower to explain than a linear model"],
 ["Works with few tuning knobs","Still overfits when leaves are small (train AUC 0.757 here)"],
],[4819,4819]));
c.push(SP());
c.push(H2("4.5 Model 4: Gradient boosting"));
c.push(P("Gradient boosting builds shallow trees one after another, each fitted to the errors of the ensemble so far, and adds them with a small learning rate. I used scikit-learn's HistGradientBoostingClassifier, which handles categorical columns and missing values natively. The best validation setting was **learning rate 0.03, depth 3, 300 iterations, L2 penalty 1.0, minimum 40 per leaf**: slow, shallow and cautious."));
c.push(T(["Strengths","Weaknesses in this context"],[
 ["Typically the most accurate tabular method","More hyperparameters to tune and to monitor for overfitting"],
 ["Native handling of missing reviews and categories","Needs early stopping or strong regularisation (Section 7)"],
 ["Learns interactions such as discount x channel on its own","Harder to explain; needs permutation importance or SHAP"],
],[4819,4819]));
c.push(SP());
c.push(H2("4.6 Expected performance before looking at the results"));
c.push(P("Using only information known at the first order, I expected behaviour to be hard to predict: customers decide again weeks later, influenced by events nobody records. My reasoned expectation was therefore a **modest ranking ability (AUC roughly 0.60 to 0.70)** for all four models, with gradient boosting and the random forest slightly ahead if nonlinear interactions mattered, and the single tree at the bottom. The measured results are compared with this expectation in Section 6.3."));

// ---------- 5 METRICS ----------
c.push(H1("5. Evaluation Metrics"));
c.push(P("Accuracy is a poor yardstick when only about one customer in five repeats, since a model that predicts 'no repeat' for everyone is already 80% accurate. I therefore report a set of metrics, each chosen for a business reason."));
c.push(T(["Metric","What it measures","Why it matters here"],[
 ["ROC-AUC","Probability that a random repeater is ranked above a random non-repeater","Overall ranking quality, independent of threshold"],
 ["PR-AUC (average precision)","Precision across recall levels","More informative than ROC-AUC when the positive class is a minority"],
 ["Precision and recall at a threshold","Of flagged customers, how many repeat; of repeaters, how many are flagged","Links directly to campaign cost and missed opportunity"],
 ["F1","Harmonic mean of precision and recall","Single summary to choose a working threshold"],
 ["Lift in the top decile","Repeat rate in the top 10% divided by the overall rate","How much a limited budget is concentrated"],
 ["Log loss and Brier score","Quality of the probabilities themselves","Expected profit depends on honest probabilities"],
 ["RMSE and MAE (Task B)","Typical error in days until the second order","Timing of reminder messages"],
],[2400,3600,3638]));
c.push(SP());
c.push(H2("5.1 A worked example at one threshold"));
c.push(P("The test set contains 10,024 customers, of whom 1,999 (19.9%) repeated. Suppose the retention team flags every customer whose predicted probability is at least 0.25, using the gradient boosting model."));
const th=R.threshold.find(r=>r[0]==0.25);
c.push(T(["Quantity","Calculation","Value"],[
 ["Customers flagged","Count with probability >= 0.25",th[4].toLocaleString()],
 ["Precision",`Flagged customers who repeated / flagged`,f1(th[1])],
 ["Recall","Repeaters caught / all 1,999 repeaters",f1(th[2])],
 ["Repeaters caught (approx.)",`${th[4].toLocaleString()} x ${th[1].toFixed(3)}`,Math.round(th[4]*th[1]).toLocaleString()],
 ["F1","2PR / (P + R)",th[3].toFixed(3)],
],[3000,4400,2238],{numeric:true}));
c.push(SP());
c.push(P("The same model at a threshold of 0.40 would flag only 812 customers with 42.6% precision but find just 17.3% of repeaters. Which threshold is right is a business choice, set by the cost of a nudge and the margin on a reorder, not a modelling choice (Section 9.4)."));
c.push(H2("5.2 Secondary metric for regression"));
c.push(P("For days-to-repeat, RMSE is the main metric because it penalises large timing misses, and MAE is reported beside it because it reads in plain days. Both are compared with a naive model that always predicts the average gap."));

// ---------- 6 VALIDATION & RESULTS ----------
c.push(H1("6. Validation Strategy and Results"));
c.push(H2("6.1 How the models are validated"));
c.push(N("**Time-based hold-out.** Train on the earliest customers, tune on the next period, and test on the latest. A 90-day label means a customer's outcome is only known three months after the first order, so training windows end at least 90 days before the period being predicted.","num1"));
c.push(N("**Rolling-origin cross-validation.** Four folds, each trained on everything older than the fold and tested on the next three months. Ordinary shuffled k-fold would let the model learn from the future.","num1"));
c.push(N("**Tuning only on validation data.** The test period is touched once, after settings are frozen. Final models are refit on train plus validation.","num1"));
c.push(N("**Uncertainty from bootstrapping.** Test customers were resampled 300 times to produce 95% confidence intervals and paired comparisons between models.","num1"));
c.push(N("**Leakage checks.** Features come only from information available at the first order. Scalers, encoders and imputers are fitted inside the training fold using scikit-learn pipelines.","num1"));
c.push(H2("6.2 Test-set results"));
c.push(T(["Model","ROC-AUC","95% CI","PR-AUC","Log loss","Brier","Top-10% lift"],
 ["lr","gb","rf","dt"].map(k=>[{lr:"Logistic regression",gb:"Gradient boosting",rf:"Random forest",dt:"Decision tree"}[k],f3(te[k].auc),`${f3(R.auc_ci[k][0])} to ${f3(R.auc_ci[k][1])}`,f3(te[k].pr_auc),f3(te[k].logloss),f3(te[k].brier),te[k].lift_top10.toFixed(2)+"x"]).concat([["No-skill baseline",f3(R.baseline.auc),"n/a",f3(R.baseline.pr_auc),f3(R.baseline.logloss),f3(R.baseline.brier),R.baseline.lift_top10.toFixed(2)+"x"]]),
 [2200,1000,1700,1000,1000,900,1838],{numeric:true,hl:[0]}));
c.push(CAP("Table 6.1. Final test results (July to December 2025). Best model highlighted."));
c.push(IMG("fig1_models.png",600,240));
c.push(CAP("Figure 6.1. Test-set ROC-AUC with bootstrap intervals, and PR-AUC against the no-skill line."));
c.push(P(`Three observations stand out. First, every model clearly beats the baseline, so the features carry real signal. Second, the ordering is logistic regression, gradient boosting, random forest, decision tree. Third, the gap between the top two is small but not zero: in a paired bootstrap, gradient boosting minus logistic regression averaged ${R.gb_minus_lr[0].toFixed(3)} AUC with an interval of ${R.gb_minus_lr[1].toFixed(3)} to ${R.gb_minus_lr[2].toFixed(3)}, which excludes zero. Gradient boosting beat the random forest by ${R.gb_minus_rf[0].toFixed(3)} (interval ${R.gb_minus_rf[1].toFixed(3)} to ${R.gb_minus_rf[2].toFixed(3)}). These are small differences, so the practical conclusion is that linear and boosted models are nearly interchangeable for ranking here.`));
c.push(H2("6.3 Expectation versus measurement"));
c.push(T(["Expectation","Measured","Verdict"],[
 ["All models AUC between 0.60 and 0.70",`${f3(te.dt.auc)} to ${f3(te.lr.auc)}`,"Confirmed"],
 ["Boosting and forest slightly ahead of linear",`Logistic regression ahead of both by ${(te.lr.auc-te.gb.auc).toFixed(3)} and ${(te.lr.auc-te.rf.auc).toFixed(3)}`,"**Not confirmed.** Heavy regularisation helped the linear model more than flexibility helped the trees"],
 ["Single tree weakest",`Decision tree lowest at ${f3(te.dt.auc)}`,"Confirmed"],
],[3300,3300,3038]));
c.push(SP());
c.push(P("I am recording the mismatch because it is the most useful result of the experiment. My expectation came from the general reputation of boosting on tabular data. In this setting, though, the effects are many, small and mostly additive, with a large dose of unexplained noise, which is exactly where a regularised linear model does well."));
c.push(H2("6.4 Do the engineered features help?"));
c.push(T(["Model","AUC with raw features only","AUC with engineered features","Change"],[
 ["Logistic regression",f3(R.lr_raw_only.auc),f3(te.lr.auc),(te.lr.auc-R.lr_raw_only.auc>=0?"+":"")+(te.lr.auc-R.lr_raw_only.auc).toFixed(3)],
 ["Gradient boosting",f3(R.gb_raw_only.auc),f3(te.gb.auc),(te.gb.auc-R.gb_raw_only.auc>=0?"+":"")+(te.gb.auc-R.gb_raw_only.auc).toFixed(3)],
],[2800,2400,2600,1838],{numeric:true}));
c.push(SP());
c.push(P("Engineered features lifted the linear model by about half a point of AUC and left boosting unchanged. That is the expected pattern: trees discover interactions by themselves, while a linear model needs them handed over. The gain is small, and I would not claim more than that."));
c.push(H2("6.5 Stability across time"));
const cvr=R.rolling_cv; const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
c.push(T(["Fold (test window)","Logistic regression","Gradient boosting"],[
 ["Nov 2024 to Jan 2025",f3(cvr.lr[0]),f3(cvr.gb[0])],["Feb to Apr 2025",f3(cvr.lr[1]),f3(cvr.gb[1])],["May to Jul 2025",f3(cvr.lr[2]),f3(cvr.gb[2])],["Aug to Oct 2025",f3(cvr.lr[3]),f3(cvr.gb[3])],["**Mean**",`**${f3(avg(cvr.lr))}**`,`**${f3(avg(cvr.gb))}**`]],
 [3638,3000,3000],{numeric:true}));
c.push(CAP("Table 6.2. Rolling-origin cross-validation AUC."));
c.push(P(`Both models move by about 0.03 AUC between windows, and logistic regression is ahead in all four. A shuffled random split on the same data gave gradient boosting an AUC of ${f3(R.random_split_gb_auc)}, against ${f3(te.gb.auc)} on the genuine future test period. That optimism of about 0.015 is the price of validating carelessly, and it would have been larger with stronger drift.`));

// ---------- 7 OVERFITTING ----------
c.push(H1("7. Overfitting, Underfitting and Robustness"));
c.push(H2("7.1 What I measured"));
c.push(IMG("fig2_overfit.png",600,240));
c.push(CAP("Figure 7.1. Left: tree depth against train and validation AUC. Right: boosting iterations without regularisation or early stopping."));
c.push(T(["Max tree depth","Train AUC","Validation AUC","Gap","Diagnosis"],
 R.dt_depth_curve.map(r=>[r[0],f3(r[1]),f3(r[2]),(r[1]-r[2]).toFixed(3),r[0]=="2"||r[0]=="3"?"Underfit":(r[0]=="5"||r[0]=="8"?"Reasonable":"Overfit")]),
 [1700,1700,1900,1500,2838],{numeric:true,hl:[3]}));
c.push(SP());
c.push(P(`A depth-2 tree is too simple (validation AUC ${f3(R.dt_depth_curve[0][2])}). Validation performance peaks near depth 8 at ${f3(R.dt_depth_curve[3][2])}, then falls as the tree memorises individual customers; a fully grown tree reaches a train AUC of ${f3(R.dt_depth_curve[6][1])} but only ${f3(R.dt_depth_curve[6][2])} on validation, barely above chance. Boosting shows the same story over iterations: when I deliberately removed its safeguards, train AUC climbed to ${f3(R.gb_iter_curve[1][R.gb_iter_curve[1].length-1])} while validation AUC peaked at about 50 trees and then slid.`));
c.push(H2("7.2 Learning curves: would more data help?"));
c.push(T(["Training customers","LR train AUC","LR test AUC","GB train AUC","GB test AUC"],
 R.learning_curve.lr.map((r,i)=>[r[1].toLocaleString(),f3(r[2]),f3(r[3]),f3(R.learning_curve.gb[i][2]),f3(R.learning_curve.gb[i][3])]),
 [2300,1800,1800,1869,1869],{numeric:true}));
c.push(SP());
c.push(P("The linear model's train and test scores converge within 0.01 once there are 15,000 customers, so adding rows will not help it much. Gradient boosting still has a train-test gap of about 0.03 at full size, though its test AUC rose from 0.632 to 0.656 as the sample grew, so it may narrow the gap with a larger sample. I read this as a practical rule: with fewer than about 30,000 first-time customers, prefer the simpler model."));
c.push(H2("7.3 Mitigation plan"));
c.push(T(["Risk","Symptom","Mitigation in this project"],[
 ["Overfitting","Train AUC far above validation AUC","Minimum leaf sizes, shallow depth, learning rate 0.03, L2 penalties, early stopping, time-based tuning"],
 ["Underfitting","Both scores low and close together","Add informative features (supply_fit, channel interactions); allow depth 5 to 8 for trees"],
 ["Data leakage","Suspiciously high AUC","Only first-order information; fit preprocessing inside pipelines; 90-day gap between train and predicted periods"],
 ["Tuning noise","Winning model changes between runs","Fixed seeds, rolling CV, paired bootstrap intervals"],
 ["Drift","Probabilities miss the actual rate","Monthly monitoring, recalibration, retraining every quarter"],
 ["Class imbalance","High accuracy but poor recall","Judge by PR-AUC and lift, choose thresholds by cost, consider class weights"],
],[1800,2800,5038]));
c.push(SP());
c.push(H2("7.4 Reference implementation"));
c.push(P("The core of the pipeline is a single scikit-learn Pipeline, so that preprocessing is fitted on training data only:"));
CODE([
"from sklearn.pipeline import Pipeline",
"from sklearn.compose import ColumnTransformer",
"from sklearn.preprocessing import OneHotEncoder, StandardScaler",
"from sklearn.impute import SimpleImputer",
"from sklearn.linear_model import LogisticRegression",
"",
"pre = ColumnTransformer([",
"    ('cat', OneHotEncoder(handle_unknown='ignore'), cat_cols),",
"    ('num', Pipeline([('imp', SimpleImputer(strategy='constant', fill_value=0)),",
"                      ('sc',  StandardScaler())]), num_cols)])",
"model = Pipeline([('pre', pre), ('clf', LogisticRegression(C=0.01, max_iter=2000))])",
"",
"train = df[df.first_order_date < '2025-03-01']",
"test  = df[df.first_order_date >= '2025-07-01']",
"model.fit(train[cat_cols + num_cols], train['repeat_90d'])",
"proba = model.predict_proba(test[cat_cols + num_cols])[:, 1]",
]).forEach(p=>c.push(p));
c.push(SP(160));

// ---------- 8 PITFALLS ----------
c.push(H1("8. Practical Pitfalls and How to Handle Them"));
c.push(H2("8.1 Drift and calibration"));
c.push(IMG("fig3_calib_lift.png",600,240));
c.push(CAP("Figure 8.1. Left: calibration of two models on the test period. Right: observed repeat rate by predicted decile."));
c.push(P(`The decile chart shows the model separating customers well: the top decile repeated at ${f1(DEC[0])} and the bottom at ${f1(DEC[9])}, a spread of nearly five to one. But the calibration curve lies below the diagonal, because the models were trained when repeating was more common. Mean predicted probability was about 24.8% while the real rate was 19.9%, an over-prediction of roughly five points. **The ranking survived the drift; the probabilities did not.** In production I would recalibrate on the latest matured cohort (with Platt scaling or isotonic regression) before computing expected profit.`));
c.push(H2("8.2 Fairness and segment robustness"));
c.push(T(["Segment","Customers","AUC","Actual repeat rate","Mean predicted (GB)"],
 Object.entries(R.groups).filter(([k])=>k.startsWith("channel")||k.startsWith("region")).map(([k,v])=>[k.replace("="," = "),v[0].toLocaleString(),f3(v[1]),f1(v[2]),f1(v[3])]),
 [2700,1500,1300,2000,2138],{numeric:true}));
c.push(SP());
c.push(P("Ranking quality is weakest for marketplace customers (AUC 0.58) and strongest for metro customers (0.67). The model also over-predicts in every segment, with the largest absolute miss for email-referral customers. Before deployment I would monitor these breakdowns each month and confirm that no region is systematically denied retention offers because the model scores it lower."));
c.push(H2("8.3 Other pitfalls"));
c.push(B("**Propensity is not uplift.** A customer likely to repeat anyway does not need a discount. This is why Section 9.4 targets the middle of the distribution, and why an A/B test is essential."));
c.push(B("**Censoring.** Using customers with fewer than 90 days of follow-up would bias the label downward, the Week 3 lesson. Every customer in this experiment has full follow-up."));
c.push(B("**Simulation realism.** Real data will contain duplicates, bots and missing values that Week 3 targets, and unknown drivers the simulation cannot imagine. Expect lower or different performance."));
c.push(B("**Multiple comparisons.** I tried 6 to 12 settings per model on validation data. Using a separate untouched test period guards against choosing a winner by luck."));
c.push(B("**Sensitive attributes.** Skin type is useful for product fit but must be handled carefully under privacy rules; avoid proxies for protected characteristics."));

// ---------- 9 INTERPRETATION ----------
c.push(H1("9. Turning Model Outputs into Business Insight"));
c.push(H2("9.1 What the linear model says"));
c.push(P("Coefficients from logistic regression translate directly into odds ratios. For standardised numeric features, the odds ratio is per one standard deviation; for category dummies it is relative to the average of the group."));
const nice={ "c__channel_marketplace":"Channel: marketplace","n__first_order_value":"First order value (+1 SD)","c__channel_email_referral":"Channel: email referral","c__channel_organic_search":"Channel: organic search","c__channel_paid_social":"Channel: paid social","c__category_eye_care":"Category: eye care","c__skin_type_sensitive":"Skin type: sensitive","c__category_moisturizer":"Category: moisturizer","c__brand_tier_mass":"Brand tier: mass","c__brand_tier_prestige":"Brand tier: prestige","n__app_user":"Uses the app","n__email_optin":"Email opt-in","n__left_review":"Left a review","n__paid_discount":"Discount on paid or marketplace channel"};
const act={ "c__channel_marketplace":"Marketplace buyers rarely return to the brand's own store; move them into owned channels early","n__first_order_value":"Bigger first baskets signal commitment","c__channel_email_referral":"Referrals are the most loyal source; invest in them","c__channel_organic_search":"Intent-driven discovery attracts people who want the product","c__channel_paid_social":"Ad-driven buyers are less likely to return; test post-purchase education","c__category_eye_care":"Niche, less habitual category","c__skin_type_sensitive":"Hesitant buyers; samples and reassurance could help","c__category_moisturizer":"Daily-use staple","c__brand_tier_mass":"Lower loyalty","c__brand_tier_prestige":"Higher loyalty","n__app_user":"Owned channel makes reminders possible","n__email_optin":"Permission to follow up helps","n__left_review":"Reviewers are no more loyal after accounting for other variables","n__paid_discount":"Deeper discounts on paid channels attract deal-seekers"};
c.push(T(["Feature","Odds ratio","Business reading"],R.lr_coef.map(r=>[nice[r[0]]||r[0],r[1].toFixed(2),act[r[0]]||""]),[3000,1200,5438],{numeric:false}));
c.push(CAP("Table 9.1. Largest effects in the logistic model, in descending order of strength. An odds ratio of 1.00 means no effect."));
c.push(P("These are associations in simulated data, not causal claims. A marketplace buyer's odds being 32% lower does not mean a discount would fix it. They are hypotheses to test, which is exactly what Weeks 6 onward are for."));
c.push(H2("9.2 What the boosted model says"));
c.push(IMG("fig4_importance.png",470,260));
c.push(CAP("Figure 9.1. Permutation importance: how much test AUC drops when each feature is shuffled."));
c.push(P("Channel and first-order value dominate, each worth about 0.047 AUC when shuffled, with app use and email opt-in far behind. The two independent methods agree on the top of the list, which increases my confidence in the interpretation. Review-based features rank low because only 14 to 22% of customers leave a review at all, so most rows carry no review signal."));
c.push(H2("9.3 Timing and segments"));
c.push(P(`**Timing (Task B).** Among repeaters, always predicting the average gap gave an RMSE of ${R.reg.mean_baseline_rmse.toFixed(1)} days. A linear regression cut it to ${R.reg.lin_rmse.toFixed(1)} days (MAE ${R.reg.lin_mae.toFixed(1)}), about 21% lower, and gradient boosting matched it at ${R.reg.gb_rmse.toFixed(1)}. Again the simple model is enough. In practice this means reminders can be scheduled around each product's days-of-supply, with an error of roughly a week and a half, not on a fixed calendar.`));
c.push(P(`**Segments (Task C).** k-means on nine behavioural and engagement variables gave low silhouette scores (about 0.12 to 0.13 for k = 2 to 7), meaning the customers do not form clean clusters. With k = 4 the groups split almost entirely on the binary flags for app use, email opt-in and sample inclusion, not on spending. Repeat rates were ${f1(R.segments[0].repeat)} for app users, ${f1(R.segments[1].repeat)} for customers with neither app nor email, ${f1(R.segments[2].repeat)} for email subscribers who got a sample, and ${f1(R.segments[3].repeat)} for email subscribers without a sample. I treat clustering as a descriptive aid, not a driver of decisions, and would trust a supervised score over these segments for targeting.`));
c.push(H2("9.4 From score to action: who should receive a nudge?"));
c.push(P("Suppose a post-purchase retention nudge (an email with usage tips and a small incentive) costs ₹40 per customer and each additional repeat order earns ₹520 in margin. The nudge does not work equally on everyone. Customers with very high scores will come back anyway; customers with very low scores will not be moved. The ones most likely to be swayed sit in the middle. For this illustration I assumed that the uplift is highest at a predicted probability near 0.30 (up to 10 percentage points) and falls to zero at 0 and 0.60. **This uplift shape is an assumption, not a result**, but the logic shows how a score becomes a decision."));
const pf=R.profit; const rs=v=>(v<0?"-":"")+"₹"+Math.abs(Math.round(v)).toLocaleString();
c.push(T(["Targeting rule (test period, 10,024 customers)","Customers nudged","Expected profit"],[
 ["Nudge everyone",pf.all[0].toLocaleString(),rs(pf.all[1])],
 ["Nudge a random 30%",pf.random30[0].toLocaleString(),rs(pf.random30[1])],
 ["Nudge the top 20% by score (most likely repeaters)",pf.top20_likely[0].toLocaleString(),rs(pf.top20_likely[1])],
 ["**Nudge the middle 40% by score**",pf.middle40[0].toLocaleString(),"**"+rs(pf.middle40[1])+"**"],
 ["Nudge the bottom 40% by score",pf.bottom40[0].toLocaleString(),rs(pf.bottom40[1])],
],[5200,2000,2438],{numeric:true,hl:[3]}));
c.push(CAP("Table 9.2. Illustrative profit under an assumed uplift curve (nudge cost ₹40, margin per extra repeat ₹520)."));
c.push(P("Under these assumptions, only the middle band earns a profit. That is the strategic point of the report: the model's value comes from deciding **whom not to spend on**, and the central claim must be validated with a randomised holdout before any real budget is moved."));

// ---------- 10 DECISION ----------
c.push(H1("10. Final Recommendation"));
c.push(CALL("Model selection decision",[
 "**Primary model: regularised logistic regression** with the engineered features in Section 3.2. It had the best test AUC and PR-AUC, the best log loss, the most stable rolling-CV results, the smallest train-test gap, and it can be explained to a brand manager in one slide.",
 "**Challenger: gradient boosting** (learning rate 0.03, depth 3). Keep it running in shadow mode, and promote it only if it beats the champion by a clear margin on real data, for example when the paired bootstrap interval sits above zero.",
 "**Timing:** linear regression on days-to-repeat for scheduling reminders.",
 "**Segments:** treat k-means as a descriptive aid only.",
]));
c.push(SP());
c.push(H2("10.1 Next steps"));
c.push(N("Rerun this exact pipeline on the real cleaned data and report how far performance moves from the simulated benchmarks.","num2"));
c.push(N("Recalibrate probabilities on the most recent matured cohort and set up monthly monitoring of AUC, calibration and drift by channel and region.","num2"));
c.push(N("Run a randomised nudge test with a holdout group to measure true uplift, then consider uplift models (two-model approach or causal forests).","num2"));
c.push(N("Add text signals from review content and product ingredient features once real review data are joined.","num2"));
c.push(N("Extend toward customer lifetime value with BG/NBD and survival models when multi-order histories are available.","num2"));
c.push(H2("10.2 Limitations"));
c.push(P("All numbers are from simulated data, so they show how methods behave, not how any specific brand performs. The simulation contains a sizeable unexplained noise term by design, which holds AUC to about 0.66, and real data may be more or less predictable. The profit illustration depends on an assumed uplift curve. Hyperparameter grids were deliberately small to keep the experiment reproducible on a single machine. Finally, correlations in Section 9 are not causal."));

// ---------- 11 REPRO ----------
c.push(H1("11. Tools and Reproducibility"));
c.push(T(["Component","Tool","Reason"],[
 ["Data handling","pandas, NumPy","Standard table operations and vectorised maths"],
 ["Models","scikit-learn 1.9 (LogisticRegression, DecisionTreeClassifier, RandomForestClassifier, HistGradientBoostingClassifier, KMeans)","One consistent API, pipelines that prevent leakage"],
 ["Validation","Time-based splits, rolling-origin folds, bootstrap resampling","Respects chronology and quantifies uncertainty"],
 ["Interpretation","Permutation importance, odds ratios, calibration curves","Model-agnostic checks that work for every algorithm"],
 ["Visualisation","matplotlib","All figures in this report"],
 ["Reproducibility","Fixed random seeds, a single metrics file, code kept under version control","Every number can be regenerated"],
],[1900,4300,3438]));
c.push(SP());
c.push(P("Further tools I would add when moving to real data: SHAP for local explanations, Optuna or randomised search for wider tuning, MLflow for experiment tracking, and Evidently or a custom job for drift monitoring."));

// ---------- REFERENCES ----------
c.push(H1("References"));
["Breiman, L. (2001). Random forests. Machine Learning, 45(1), 5–32.",
 "Fader, P. S., Hardie, B. G. S., & Lee, K. L. (2005). 'Counting your customers' the easy way: An alternative to the Pareto/NBD model. Marketing Science, 24(2), 275–284.",
 "Friedman, J. H. (2001). Greedy function approximation: A gradient boosting machine. Annals of Statistics, 29(5), 1189–1232.",
 "Hastie, T., Tibshirani, R., & Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer.",
 "Niculescu-Mizil, A., & Caruana, R. (2005). Predicting good probabilities with supervised learning. Proceedings of ICML 2005.",
 "Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. Journal of Machine Learning Research, 12, 2825–2830.",
 "Saito, T., & Rehmsmeier, M. (2015). The precision-recall plot is more informative than the ROC plot when evaluating binary classifiers on imbalanced datasets. PLOS ONE, 10(3), e0118432.",
].forEach(r=>c.push(new Paragraph({children:runs(r,{size:20}),spacing:{after:100,line:280},indent:{left:360,hanging:360}})));

const num=(ref)=>({reference:ref,levels:[{level:0,format:LevelFormat.DECIMAL,text:"%1.",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:540,hanging:360}}}}]});
const doc=new Document({
 creator:"Vivek Kumar Mandal",title:"Week 5: Predictive Modeling and Algorithm Selection",
 styles:{default:{document:{run:{font:F,size:22}}},paragraphStyles:[
  {id:"Heading1",name:"Heading 1",basedOn:"Normal",next:"Normal",quickFormat:true,run:{font:F,size:34,bold:true,color:NAVY},paragraph:{spacing:{before:360,after:160},keepNext:true,outlineLevel:0,border:{bottom:{style:BorderStyle.SINGLE,size:6,color:TEAL,space:4}}}},
  {id:"Heading2",name:"Heading 2",basedOn:"Normal",next:"Normal",quickFormat:true,run:{font:F,size:26,bold:true,color:TEAL},paragraph:{spacing:{before:260,after:100},keepNext:true,outlineLevel:1}},
  {id:"Heading3",name:"Heading 3",basedOn:"Normal",next:"Normal",quickFormat:true,run:{font:F,size:23,bold:true,color:NAVY},paragraph:{spacing:{before:200,after:80},keepNext:true,outlineLevel:2}}]},
 numbering:{config:[{reference:"bul",levels:[{level:0,format:LevelFormat.BULLET,text:"•",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:540,hanging:300}}}},{level:1,format:LevelFormat.BULLET,text:"–",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:1000,hanging:300}}}}]},num("num"),num("num1"),num("num2")]},
 sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1200,bottom:1100,left:1134,right:1134}},titlePage:true},
  headers:{default:new Header({children:[new Paragraph({children:[new TextRun({text:"Week 5 | Predictive Modeling and Algorithm Selection",font:F,size:16,color:GREY})],border:{bottom:{style:BorderStyle.SINGLE,size:4,color:"BFC9D4",space:4}}})]}),first:new Header({children:[new Paragraph({children:[]})]})},
  footers:{default:new Footer({children:[new Paragraph({tabStops:[{type:TabStopType.RIGHT,position:W}],children:[new TextRun({text:"Vivek Kumar Mandal  |  Beauty & Wellness Data Science",font:F,size:16,color:GREY}),new TextRun({children:["\tPage ",PageNumber.CURRENT],font:F,size:16,color:GREY})]})]}),first:new Footer({children:[new Paragraph({children:[]})]})},
  children:c}]});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync("/mnt/user-data/outputs/Week5_Predictive_Modeling.docx",b);console.log("ok")});
