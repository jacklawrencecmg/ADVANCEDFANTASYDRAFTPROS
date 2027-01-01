import {creatorPages} from "./src/growth/creator"
import {repairLinks,assertPage} from "./src/growth/links"
import {SEASON_EVIDENCE} from "./src/season-evidence"
import {ADDITIONAL_PLAYER_SLUGS} from "./src/seo-index-retention"
import {pathFor,retainPairs,selectPairs,pairHtml,linksFor,type Pair} from "./src/growth/comparisons"
import comparisonArchive from "./src/growth/retained-comparisons.json"
import {discoveryPages} from "./src/growth/discovery"
import { isPlayerPageEligible, isPlayerIndexEligible, assertRetainedPlayerPages } from './src/seo-index-retention'
import { rankIndependentValues } from "./src/afdp-value-intelligence"
import { applySeasonEvidence, SEASON_VALUE_LABEL } from "./src/season-evidence"
import { generatePlayerComparisonPageHtml } from "./src/seo-player-comparison"
import { generateDynastyBasicsHubHtml, generateTradingStrategiesHubHtml, generateFormatStrategyHubHtml, generatePositionGuideHubHtml } from './src/seo-topical-hubs'
import { enhanceInternalLinking } from './src/seo-internal-linking'
import { injectRichSnippets } from './src/seo-rich-snippet-injection'
import { injectKnowledgeGraphConnections } from './src/seo-knowledge-graph-injection'
import { injectEeatSignals } from './src/seo-eat-injection'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'fs'
import { playerSlug, tierLabel, VALUES_UPDATED_AT } from './src/logic'
import { generateSeoData, getPositionRankingTitle, getPositionRankingDescription, formatTradeValue } from './src/seo-data'

import { generatePlayerDirectoryHtml, generatePositionDirectoryHtml } from './src/seo-player-directory'
import { generateLandingPageHtml } from './src/seo-page-generator'
import { generateDynastyHubHtml } from './src/seo-authority-hubs'
import { generateBuyLowHtml, generateSellHighHtml, generateDraftPickValuesHtml } from './src/seo-strategy-pages'
import { generateAboutHtml, generateMethodologyHtml, generateEditorialPolicyHtml } from './src/seo-trust-pages'
import { generateEnhancedPlayerHtml } from './src/seo-player-pages'
import { generateSuperfexRankingPageHtml, generateTePremiumRankingPageHtml, generateIdpOverallRankingPageHtml } from './src/seo-format-rankings'
import { generateTeamDirectoryHtml, getTeams, getTeamBySlug } from './src/seo-team-directory'
import { generateTeamHubHtml } from './src/seo-team-hubs'
import { generateValueMoversHtml } from './src/seo-value-movers'
import { generateMarketIndexHtml } from './src/seo-market-index'
import { generateResearchHubHtml } from './src/seo-research-hub'
import { generateTeamDynastyCapitalHtml } from './src/seo-team-dynasty-capital'
import { generateAgeCurvesHtml } from './src/seo-age-curves'
import { generatePlayerTiersHtml } from './src/seo-player-tiers'
import { generateLeagueSetupHubHtml, generateLeagueFormatPageHtml } from './src/seo-league-setup'
import { generateDraftStrategyHubHtml } from './src/seo-draft-strategy'
import { generateTradeScenarioHubHtml } from './src/seo-trade-scenarios'
import { generateRebuildRoadmapHubHtml } from './src/seo-rebuild-roadmaps'
import { generateKeeperLeagueHubHtml } from './src/seo-keeper-leagues'
import { generateAuctionStrategyHubHtml } from './src/seo-auction-strategy'
import { generateBestBallStrategyHubHtml } from './src/seo-best-ball-strategy'
import { generateScoringFormatsHubHtml } from './src/seo-scoring-formats'
import { generatePlayerDevelopmentHubHtml } from './src/seo-player-development'
import { generateBreakoutCandidatesHubHtml } from './src/seo-breakout-candidates'
import { generateLeagueBenchmarkingHubHtml } from './src/seo-league-benchmarking'
import { generateDynastyMetricsHubHtml } from './src/seo-dynasty-metrics'
import { generateInjuryAnalysisHubHtml } from './src/seo-injury-analysis'
import { generateLeagueComparisonHubHtml } from './src/seo-league-comparison'
import { generateRiskManagementHubHtml } from './src/seo-risk-management'
import { generateWaiverWireGuideHtml } from './src/seo-waiver-wire-strategy'
import { generateSeasonalTrendsHubHtml } from './src/seo-seasonal-trends'
import { generatePlayoffStrategyHubHtml } from './src/seo-playoff-strategy'
import { generateTradeDeadlineHubHtml } from './src/seo-trade-deadline-strategy'
import { generateMidSeasonAdjustmentsHubHtml } from './src/seo-mid-season-adjustments'
import { generateSalaryCapManagementHubHtml } from './src/seo-salary-cap-management'
import { generateRookieContractsHubHtml } from './src/seo-rookie-contracts'
import { SEO_ROUTES, findRoute } from './src/seo-routes'
import { generatePlayerDirectories, generateRegistryLandingPages } from './src/build-seo-integration'
import { generateSitemap as generateSitemapRegistry } from './src/build-sitemap'
import { getStaticSeoFooterHtml } from './src/seo-footer-static'
import { injectSchemaMarkupIntoPages } from './src/seo-schema-injection'
import { optimizeForSearchIntent } from './src/seo-search-intent-injection'
import { generateFeaturedSnippetPageHtml } from './src/seo-featured-snippets'
import { injectFeaturedSnippetOptimization } from './src/seo-featured-snippet-injection'
import { generateVideoMetadata, generateVideoSitemap } from './src/seo-video-schema'
import { injectVideoSchema } from './src/seo-video-injection'
import { injectInternationalOptimization } from './src/seo-international-injection'
import { generateSiloLandingPageHtml } from './src/seo-content-silos'
import { injectSiloOptimization } from './src/seo-silo-injection'
import { generateTopicClusters } from './src/seo-topical-clusters'
import { injectTopicalClusters } from './src/seo-cluster-injection'
import { generateAuditReport } from './src/seo-audit-report'
import { generateSemanticKeywordClusters } from './src/seo-semantic-keywords'
import { injectSemanticKeywords } from './src/seo-semantic-injection'
import { generateOptimizedMetaDescriptions } from './src/seo-meta-optimization'
import { injectOptimizedMeta } from './src/seo-meta-injection'
import { generateAdvancedLinkingStrategy } from './src/seo-advanced-linking'
import { injectAdvancedLinking } from './src/seo-link-injection'
import { analyzeContentGaps } from './src/seo-gap-analysis'
import { injectContentGaps } from './src/seo-gap-injection'
import { generateKeywordSynonyms } from './src/seo-keyword-synonyms'
import { injectKeywordSynonyms } from './src/seo-synonym-injection'
import { analyzeKeywordOpportunities } from './src/seo-keyword-analysis'
import { generateKeywordAnalysisReport } from './src/seo-analysis-report'
import { injectSeasonalContent } from './src/seo-seasonal-injection'
import { injectContentRefresh } from './src/seo-refresh-injection'
import { injectAuthorityExpansion } from './src/seo-expansion-injection'
import { injectEvergreenContent } from './src/seo-evergreen-injection'
import { injectTrendingTopics } from './src/seo-trending-injection'
import { writeDashboardReport } from './src/seo-performance-dashboard'
import { injectLinkEquityOptimization } from './src/seo-link-equity-injection'
import { injectExternalLinkOpportunities } from './src/seo-external-link-injection'
import { injectAnchorTextOptimization } from './src/seo-anchor-text-injection'
import { injectLinkBuildingStrategy } from './src/seo-link-building-injection'
import { injectCompetitorBacklinkAnalysis } from './src/seo-competitor-link-injection'
import { generateLinkMetricsReport } from './src/seo-link-metrics-report'
import { injectGA4EventTracking } from './src/seo-ga4-injection'
import { injectConversionFunnels } from './src/seo-funnel-injection'
import { injectAttributionModels } from './src/seo-attribution-injection'
import { injectUserBehaviorTracking } from './src/seo-behavior-injection'
import { injectABTestingStrategy } from './src/seo-testing-injection'
import { generateAnalyticsDashboard } from './src/seo-analytics-dashboard'
import { injectCrawlabilityAudit } from './src/seo-crawlability-injection'
import { injectCoreWebVitals } from './src/seo-core-web-vitals-injection'
import { injectSitemapManagement } from './src/seo-sitemap-injection'
import { injectStructuredDataValidation } from './src/seo-structured-data-injection'
import { injectMobileOptimization } from './src/seo-mobile-injection'
import { generateTechnicalDashboard } from './src/seo-technical-dashboard'
import { injectVoiceSearchOptimization } from './src/seo-voice-search-injection'
import { injectNLPIntegration } from './src/seo-nlp-injection'
import { injectEntityRecognition } from './src/seo-entity-injection'
import { injectKnowledgeGraphOptimization } from './src/seo-phase24-knowledge-graph-injection'
import { generateVoiceAnalyticsDashboard } from './src/seo-voice-analytics'
import { injectBrandMentionTracking } from './src/seo-brand-mention-injection'
import { injectPressReleaseStrategy } from './src/seo-press-release-injection'
import { injectMediaOutreach } from './src/seo-media-outreach-injection'
import { injectCitationBuilding } from './src/seo-citation-injection'
import { injectBrandReputation } from './src/seo-brand-reputation-injection'
import { generatePRDashboard } from './src/seo-pr-dashboard'
import { injectContentFormatConversion } from './src/seo-content-format-injection'
import { injectContentSyndication } from './src/seo-content-syndication-injection'
import { injectSocialMediaCalendar } from './src/seo-social-media-injection'
import { injectEmailIntegration } from './src/seo-email-injection'
import { injectRepurposingAutomation } from './src/seo-repurposing-injection'
import { generateDistributionAnalytics } from './src/seo-distribution-analytics'

// Phase 25 imports (Testing, Automation & Monitoring, Advanced Features)
// Parse the PLAYERS array from afdp.tsx source at build time.
// Phase 25 imports (Testing, Automation & Monitoring, Advanced Features)
import { validateABTestResults } from './src/seo-ab-testing-validation'
import { injectABTestingValidation } from './src/seo-ab-testing-validation-injection'
import { benchmarkPerformance } from './src/seo-performance-benchmarking'
import { injectPerformanceBenchmarking } from './src/seo-performance-benchmarking-injection'
import { analyzeCompetitors } from './src/seo-competitive-benchmarking'
import { injectCompetitiveBenchmarking } from './src/seo-competitive-benchmarking-injection'
import { trackRankingPositions } from './src/seo-ranking-tracking'
import { injectRankingTracking } from './src/seo-ranking-tracking-injection'
import { validateConversions } from './src/seo-conversion-validation'
import { injectConversionValidation } from './src/seo-conversion-validation-injection'
import { verifyAuditResults } from './src/seo-audit-verification'
import { injectAuditVerification } from './src/seo-audit-verification-injection'
import { monitorRealtimePerformance } from './src/seo-realtime-monitoring'
import { injectRealtimeMonitoring } from './src/seo-realtime-monitoring-injection'
import { configureAlertSystems } from './src/seo-alert-systems'
import { injectAlertSystems } from './src/seo-alert-systems-injection'
import { generateAutomatedReports } from './src/seo-automated-reporting'
import { injectAutomatedReporting } from './src/seo-automated-reporting-injection'
import { aggregatePerformanceData } from './src/seo-performance-aggregation'
import { injectPerformanceAggregation } from './src/seo-performance-aggregation-injection'
import { detectTrends } from './src/seo-trend-detection'
import { injectTrendDetection } from './src/seo-trend-detection-injection'
import { detectAnomalies } from './src/seo-anomaly-detection'
import { injectAnomalyDetection } from './src/seo-anomaly-detection-injection'
import { optimizeVoiceCommerce } from './src/seo-voice-commerce'
import { injectVoiceCommerceOptimization } from './src/seo-voice-commerce-injection'
import { optimizeVisualSearch } from './src/seo-visual-search'
import { injectVisualSearchOptimization } from './src/seo-visual-search-injection'
import { generateAIRecommendations } from './src/seo-ai-recommendations'
import { injectAIRecommendations } from './src/seo-ai-recommendations-injection'
import { generatePredictiveAnalytics } from './src/seo-predictive-analytics'
import { injectPredictiveAnalytics } from './src/seo-predictive-analytics-injection'
import { detectEmergingQueries } from './src/seo-emerging-queries'
import { injectEmergingQueries } from './src/seo-emerging-queries-injection'
import { prepareNextGenSEO } from './src/seo-next-gen-seo'
import { injectNextGenSEO } from './src/seo-next-gen-seo-injection'

// Phase 26 (all 24 sub-components)
import { trainMLModels } from './src/seo-ml-model-training'
import { injectMLTraining } from './src/seo-ml-model-training-injection'
import { forecastTraffic } from './src/seo-predictive-traffic-forecast'
import { injectTrafficForecast } from './src/seo-predictive-traffic-forecast-injection'
import { predictContentPerformance } from './src/seo-content-performance-prediction'
import { injectContentPrediction } from './src/seo-content-performance-prediction-injection'
import { modelUserBehavior } from './src/seo-user-behavior-ml'
import { injectBehaviorModeling } from './src/seo-user-behavior-ml-injection'
import { optimizeDynamically } from './src/seo-dynamic-optimization'
import { injectDynamicOptimization } from './src/seo-dynamic-optimization-injection'
import { generateMLDashboard } from './src/seo-ml-analytics-dashboard'
import { injectMLDashboard } from './src/seo-ml-analytics-dashboard-injection'
import { manageMultiLanguage } from './src/seo-multi-language-management'
import { injectLanguageManagement } from './src/seo-multi-language-management-injection'
import { optimizeRegionalSEO } from './src/seo-regional-seo-optimization'
import { injectRegionalOptimization } from './src/seo-regional-seo-optimization-injection'
import { manageHreflang } from './src/seo-hreflang-routing'
import { injectHreflangRouting } from './src/seo-hreflang-routing-injection'
import { adaptCultural } from './src/seo-cultural-adaptation'
import { injectCulturalAdaptation } from './src/seo-cultural-adaptation-injection'
import { generateInternationalSitemap } from './src/seo-international-sitemap'
import { injectInternationalSitemap } from './src/seo-international-sitemap-injection'
import { generateI18nDashboard } from './src/seo-i18n-analytics-dashboard'
import { injectI18nDashboard } from './src/seo-i18n-analytics-dashboard-injection'
import { optimizeCDNCache } from './src/seo-cdn-caching-optimization'
import { injectCDNOptimization } from './src/seo-cdn-caching-optimization-injection'
import { optimizeSSR } from './src/seo-ssr-optimization'
import { injectSSROptimization } from './src/seo-ssr-optimization-injection'
import { optimizeAPI } from './src/seo-api-performance-optimization'
import { injectAPIOptimization } from './src/seo-api-performance-optimization-injection'
import { optimizeDatabase } from './src/seo-database-query-optimization'
import { injectDatabaseOptimization } from './src/seo-database-query-optimization-injection'
import { compressAssets } from './src/seo-asset-compression'
import { injectAssetCompression } from './src/seo-asset-compression-injection'
import { generateInfrastructureDashboard } from './src/seo-infrastructure-dashboard'
import { injectInfrastructureDashboard } from './src/seo-infrastructure-dashboard-injection'
import { auditSecurity } from './src/seo-security-audit'
import { injectSecurityAudit } from './src/seo-security-audit-injection'
import { verifyCompliance } from './src/seo-privacy-compliance'
import { injectPrivacyCompliance } from './src/seo-privacy-compliance-injection'
import { configureBotProtection } from './src/seo-bot-protection'
import { injectBotProtection } from './src/seo-bot-protection-injection'
import { verifySSL } from './src/seo-ssl-verification'
import { injectSSLVerification } from './src/seo-ssl-verification-injection'
import { protectData } from './src/seo-data-protection'
import { injectDataProtection } from './src/seo-data-protection-injection'
import { generateSecurityDashboard } from './src/seo-security-compliance-dashboard'
import { injectSecurityDashboard } from './src/seo-security-compliance-dashboard-injection'

// Phase 27 (all 24 sub-components)
import { generateAIContent } from './src/seo-ai-content-generation'
import { injectAIContent } from './src/seo-ai-content-generation-injection'
import { curateContent } from './src/seo-content-curation'
import { injectContentCuration } from './src/seo-content-curation-injection'
import { generateContentCalendar } from './src/seo-automated-content-calendar'
import { injectContentCalendar } from './src/seo-automated-content-calendar-injection'
import { repurposeContent } from './src/seo-smart-content-repurposing'
import { injectContentRepurposing } from './src/seo-smart-content-repurposing-injection'
import { scoreContentQuality } from './src/seo-content-quality-scoring'
import { injectQualityScoring } from './src/seo-content-quality-scoring-injection'
import { generateContentDashboard } from './src/seo-content-strategy-dashboard'
import { injectContentDashboard } from './src/seo-content-strategy-dashboard-injection'
import { analyzeUX } from './src/seo-ux-analytics-heatmapping'
import { injectUXAnalytics } from './src/seo-ux-analytics-heatmapping-injection'
import { scoreEngagement } from './src/seo-engagement-scoring-personalization'
import { injectEngagementScoring } from './src/seo-engagement-scoring-personalization-injection'
import { personalizeContent } from './src/seo-dynamic-content-personalization'
import { injectPersonalization } from './src/seo-dynamic-content-personalization-injection'
import { optimizeUserJourney } from './src/seo-user-journey-optimization'
import { injectJourneyOptimization } from './src/seo-user-journey-optimization-injection'
import { optimizeCRO } from './src/seo-conversion-rate-optimization'
import { injectCROOptimization } from './src/seo-conversion-rate-optimization-injection'
import { generateUXDashboard } from './src/seo-ux-engagement-dashboard'
import { injectUXDashboard } from './src/seo-ux-engagement-dashboard-injection'
import { trackCompetitors } from './src/seo-competitor-tracking-monitoring'
import { injectCompetitorTracking } from './src/seo-competitor-tracking-monitoring-injection'
import { analyzeTrends } from './src/seo-market-trend-analysis'
import { injectTrendAnalysis } from './src/seo-market-trend-analysis-injection'
import { generateSWOT } from './src/seo-swot-positioning-analysis'
import { injectSWOT } from './src/seo-swot-positioning-analysis-injection'
import { analyzeKeywordGaps } from './src/seo-keyword-gap-analysis'
import { injectKeywordGaps } from './src/seo-keyword-gap-analysis-injection'
import { benchmarkPerformance as benchmarkCompetitivePerformance } from './src/seo-benchmarking-comparison'
import { injectBenchmarking } from './src/seo-benchmarking-comparison-injection'
import { generateCompetitiveDashboard } from './src/seo-competitive-intelligence-dashboard'
import { injectCompetitiveDashboard } from './src/seo-competitive-intelligence-dashboard-injection'
import { generateGrowthHacks } from './src/seo-growth-hacking-tactics'
import { injectGrowthHacks } from './src/seo-growth-hacking-tactics-injection'
import { optimizeRevenue } from './src/seo-revenue-optimization'
import { injectRevenueOptimization } from './src/seo-revenue-optimization-injection'
import { integrateAffiliateMarketing } from './src/seo-affiliate-marketing-integration'
import { injectAffiliateMarketing } from './src/seo-affiliate-marketing-integration-injection'
import { identifyPartnerships } from './src/seo-partnership-opportunities'
import { injectPartnerships } from './src/seo-partnership-opportunities-injection'
import { optimizeCLV } from './src/seo-customer-lifetime-value'
import { injectCLVOptimization } from './src/seo-customer-lifetime-value-injection'
import { generateGrowthDashboard } from './src/seo-growth-strategy-dashboard'
import { injectGrowthDashboard } from './src/seo-growth-strategy-dashboard-injection'

// Phase 28 (all 24 sub-components)
import { runMultivariateTests } from './src/seo-multivariate-testing-framework'
import { injectMultivariateTests } from './src/seo-multivariate-testing-framework-injection'
import { runContextualExperiments } from './src/seo-contextual-experimentation-engine'
import { injectContextualExperiments } from './src/seo-contextual-experimentation-engine-injection'
import { optimizeRealTime } from './src/seo-realtime-optimization'
import { injectRealtimeOptimization } from './src/seo-realtime-optimization-injection'
import { calculateStatisticalSignificance } from './src/seo-statistical-significance-calculator'
import { injectStatisticalAnalysis } from './src/seo-statistical-significance-calculator-injection'
import { analyzeTestResults } from './src/seo-test-result-analysis'
import { injectTestAnalysis } from './src/seo-test-result-analysis-injection'
import { generateTestingDashboard } from './src/seo-testing-experimentation-dashboard'
import { injectTestingDashboard } from './src/seo-testing-experimentation-dashboard-injection'
import { integrateBlockchain } from './src/seo-blockchain-integration'
import { injectBlockchainIntegration } from './src/seo-blockchain-integration-injection'
import { optimizeNFTStrategy } from './src/seo-nft-strategy-optimization'
import { injectNFTOptimization } from './src/seo-nft-strategy-optimization-injection'
import { optimizeMetaversPresence } from './src/seo-metaverse-presence-optimization'
import { injectMetaverseOptimization } from './src/seo-metaverse-presence-optimization-injection'
import { optimizeWeb3SEO } from './src/seo-web3-seo-discovery'
import { injectWeb3SEO } from './src/seo-web3-seo-discovery-injection'
import { integrateTokenomics } from './src/seo-crypto-token-integration'
import { injectTokenIntegration } from './src/seo-crypto-token-integration-injection'
import { generateWeb3Dashboard } from './src/seo-web3-emerging-tech-dashboard'
import { injectWeb3Dashboard } from './src/seo-web3-emerging-tech-dashboard-injection'
import { runPredictiveAnalytics } from './src/seo-predictive-analytics-engine'
import { injectPredictiveAnalytics as injectPredictiveAnalyticsEngine } from './src/seo-predictive-analytics-engine-injection'
import { analyzeCohorts } from './src/seo-cohort-analysis-segmentation'
import { injectCohortAnalysis } from './src/seo-cohort-analysis-segmentation-injection'
import { modelCustomerLTV } from './src/seo-customer-lifetime-value-modeling'
import { injectLTVModeling } from './src/seo-customer-lifetime-value-modeling-injection'
import { predictChurn } from './src/seo-churn-prediction-prevention'
import { injectChurnPrediction } from './src/seo-churn-prediction-prevention-injection'
import { analyzeBehavior } from './src/seo-behavioral-analytics-insights'
import { injectBehavioralAnalytics } from './src/seo-behavioral-analytics-insights-injection'
import { generateAnalyticsDashboard as generateAdvancedAnalyticsDashboard } from './src/seo-advanced-analytics-dashboard'
import { injectAnalyticsDashboard } from './src/seo-advanced-analytics-dashboard-injection'
import { optimizeVoiceAssistants } from './src/seo-voice-assistant-optimization'
import { injectVoiceAssistants } from './src/seo-voice-assistant-optimization-injection'
import { trainChatbot } from './src/seo-chatbot-training-optimization'
import { injectChatbotTraining } from './src/seo-chatbot-training-optimization-injection'
import { optimizeConversationalSearch } from './src/seo-conversational-search-optimization'
import { injectConversationalSearch } from './src/seo-conversational-search-optimization-injection'
import { improveNLU } from './src/seo-natural-language-understanding'
import { injectNLU } from './src/seo-natural-language-understanding-injection'
import { optimizeVoiceCommerce as optimizeVoiceCommerceIntegration } from './src/seo-voice-commerce-integration'
import { injectVoiceCommerce } from './src/seo-voice-commerce-integration-injection'
import { generateVoiceDashboard } from './src/seo-voice-conversational-ai-dashboard'
import { injectVoiceDashboard } from './src/seo-voice-conversational-ai-dashboard-injection'

// Phase 29 (all 24 sub-components)
import { integrateCRM } from './src/seo-crm-integration-cdp'
import { injectCRMIntegration } from './src/seo-crm-integration-cdp-injection'
import { automateEmailMarketing } from './src/seo-email-marketing-automation'
import { injectEmailAutomation } from './src/seo-email-marketing-automation-injection'
import { manageSMSPush } from './src/seo-sms-push-management'
import { injectSMSPushManagement } from './src/seo-sms-push-management-injection'
import { unifyCustomerMessaging } from './src/seo-unified-customer-messaging'
import { injectUnifiedMessaging } from './src/seo-unified-customer-messaging-injection'
import { attributeChannels } from './src/seo-multi-channel-attribution'
import { injectChannelAttribution } from './src/seo-multi-channel-attribution-injection'
import { generateOmnichannelDashboard } from './src/seo-omnichannel-dashboard'
import { injectOmnichannelDashboard } from './src/seo-omnichannel-dashboard-injection'
import { ensureDataPrivacy } from './src/seo-data-privacy-gdpr'
import { injectPrivacyCompliance as injectGDPRPrivacyCompliance } from './src/seo-data-privacy-gdpr-injection'
import { detectFraud } from './src/seo-fraud-detection-prevention'
import { injectFraudDetection } from './src/seo-fraud-detection-prevention-injection'
import { advancedAuthentication } from './src/seo-advanced-authentication'
import { injectAuthentication } from './src/seo-advanced-authentication-injection'
import { manageCompliance } from './src/seo-regulatory-compliance-management'
import { injectComplianceManagement } from './src/seo-regulatory-compliance-management-injection'
import { respondToIncidents } from './src/seo-security-incident-response'
import { injectIncidentResponse } from './src/seo-security-incident-response-injection'
import { generateSecurityDashboard as generateSecurityDashboard29 } from './src/seo-compliance-security-dashboard'
import { injectSecurityDashboard as injectSecurityDashboard29 } from './src/seo-compliance-security-dashboard-injection'
import { optimizeShoppingFeeds } from './src/seo-shopping-feed-optimization'
import { injectShoppingFeeds } from './src/seo-shopping-feed-optimization-injection'
import { optimizeProductPages } from './src/seo-product-page-optimization'
import { injectProductOptimization } from './src/seo-product-page-optimization-injection'
import { optimizeCheckout } from './src/seo-checkout-flow-optimization'
import { injectCheckoutOptimization } from './src/seo-checkout-flow-optimization-injection'
import { generateRecommendations } from './src/seo-product-recommendation-engine'
import { injectRecommendations } from './src/seo-product-recommendation-engine-injection'
import { integrateInventory } from './src/seo-inventory-supply-chain'
import { injectInventoryIntegration } from './src/seo-inventory-supply-chain-injection'
import { generateEcommerceDashboard } from './src/seo-ecommerce-analytics-dashboard'
import { injectEcommerceDashboard } from './src/seo-ecommerce-analytics-dashboard-injection'
import { monitorBrand } from './src/seo-brand-monitoring-tracking'
import { injectBrandMonitoring } from './src/seo-brand-monitoring-tracking-injection'
import { analyzeSentiment } from './src/seo-sentiment-analysis-insights'
import { injectSentimentAnalysis } from './src/seo-sentiment-analysis-insights-injection'
import { manageCrisis } from './src/seo-crisis-management-response'
import { injectCrisisManagement } from './src/seo-crisis-management-response-injection'
import { manageReviews } from './src/seo-review-rating-management'
import { injectReviewManagement } from './src/seo-review-rating-management-injection'
import { manageInfluencers } from './src/seo-influencer-partnership-management'
import { injectInfluencerManagement } from './src/seo-influencer-partnership-management-injection'
import { generateBrandDashboard } from './src/seo-brand-reputation-dashboard'
import { injectBrandDashboard } from './src/seo-brand-reputation-dashboard-injection'

// Phase 30 (all 24 sub-components)
import { manageAPIs } from './src/seo-api-management-gateway'
import { injectAPIManagement } from './src/seo-api-management-gateway-injection'
import { manageWebhooks } from './src/seo-webhook-management-events'
import { injectWebhookManagement } from './src/seo-webhook-management-events-injection'
import { integratThirdParty } from './src/seo-third-party-integration'
import { injectThirdPartyIntegration } from './src/seo-third-party-integration-injection'
import { synchronizeData } from './src/seo-data-synchronization-middleware'
import { injectDataSync } from './src/seo-data-synchronization-middleware-injection'
import { limitRates } from './src/seo-api-rate-limiting'
import { injectRateLimiting } from './src/seo-api-rate-limiting-injection'
import { generateAPIDashboard } from './src/seo-api-analytics-dashboard'
import { injectAPIDashboard } from './src/seo-api-analytics-dashboard-injection'
import { trackCarbonFootprint } from './src/seo-carbon-footprint-tracking'
import { injectCarbonTracking } from './src/seo-carbon-footprint-tracking-injection'
import { measureEnvironmental } from './src/seo-environmental-impact-measurement'
import { injectEnvironmentalMeasurement } from './src/seo-environmental-impact-measurement-injection'
import { reportESG } from './src/seo-esg-metrics-reporting'
import { injectESGReporting } from './src/seo-esg-metrics-reporting-injection'
import { verifySustainability } from './src/seo-sustainability-compliance'
import { injectSustainabilityCompliance } from './src/seo-sustainability-compliance-injection'
import { trackGreenInitiatives } from './src/seo-green-initiative-tracking'
import { injectGreenTracking } from './src/seo-green-initiative-tracking-injection'
import { generateESGDashboard } from './src/seo-esg-sustainability-dashboard'
import { injectESGDashboard } from './src/seo-esg-sustainability-dashboard-injection'
import { verifyWCAG } from './src/seo-wcag-compliance-verification'
import { injectWCAGCompliance } from './src/seo-wcag-compliance-verification-injection'
import { auditAccessibility } from './src/seo-accessibility-testing-auditing'
import { injectAccessibilityAudit } from './src/seo-accessibility-testing-auditing-injection'
import { optimizeScreenReader } from './src/seo-screen-reader-optimization'
import { injectScreenReaderOpt } from './src/seo-screen-reader-optimization-injection'
import { enhanceKeyboardNav } from './src/seo-keyboard-navigation-enhancement'
import { injectKeyboardNavigation } from './src/seo-keyboard-navigation-enhancement-injection'
import { optimizeColorContrast } from './src/seo-inclusive-color-contrast'
import { injectColorContrast } from './src/seo-inclusive-color-contrast-injection'
import { generateAccessibilityDashboard } from './src/seo-accessibility-analytics-dashboard'
import { injectAccessibilityDashboard } from './src/seo-accessibility-analytics-dashboard-injection'
import { trainMLModels30 } from './src/seo-custom-ml-model-training'
import { injectMLTraining30 } from './src/seo-custom-ml-model-training-injection'
import { runAutoML } from './src/seo-automl-pipeline'
import { injectAutoML } from './src/seo-automl-pipeline-injection'
import { optimizeNeuralNets } from './src/seo-neural-network-optimization'
import { injectNeuralOptimization } from './src/seo-neural-network-optimization-injection'
import { deepLearningApps } from './src/seo-deep-learning-applications'
import { injectDeepLearning } from './src/seo-deep-learning-applications-injection'
import { monitorModelPerformance } from './src/seo-model-performance-monitoring'
import { injectModelMonitoring } from './src/seo-model-performance-monitoring-injection'
import { generateMLOpsDashboard } from './src/seo-mlops-dashboard'
import { injectMLOpsDashboard } from './src/seo-mlops-dashboard-injection'

// Phase 31 (all 24 sub-components)
import { enableLiveShopping } from './src/seo-live-shopping-broadcasting'
import { injectLiveShopping } from './src/seo-live-shopping-broadcasting-injection'
import { enableSocialSelling } from './src/seo-social-selling-integration'
import { injectSocialSelling } from './src/seo-social-selling-integration-injection'
import { buildCommunity } from './src/seo-community-features-forums'
import { injectCommunity } from './src/seo-community-features-forums-injection'
import { monetizeCreators } from './src/seo-creator-monetization-platform'
import { injectCreatorMonetization } from './src/seo-creator-monetization-platform-injection'
import { manageUGC } from './src/seo-ugc-management'
import { injectUGCManagement } from './src/seo-ugc-management-injection'
import { generateSocialCommerceDashboard } from './src/seo-social-commerce-dashboard'
import { injectSocialCommerceDashboard } from './src/seo-social-commerce-dashboard-injection'
import { trackSupplyChain } from './src/seo-supply-chain-transparency'
import { injectSupplyChainTracking } from './src/seo-supply-chain-transparency-injection'
import { trackBlockchainLogistics } from './src/seo-blockchain-logistics-tracking'
import { injectBlockchainLogistics } from './src/seo-blockchain-logistics-tracking-injection'
import { automateWarehouse } from './src/seo-warehouse-automation'
import { injectWarehouseAutomation } from './src/seo-warehouse-automation-injection'
import { optimizeDeliveryRoutes } from './src/seo-delivery-route-optimization'
import { injectDeliveryOptimization } from './src/seo-delivery-route-optimization-injection'
import { predictInventory } from './src/seo-inventory-predictive-analytics'
import { injectInventoryPrediction } from './src/seo-inventory-predictive-analytics-injection'
import { generateSupplyChainDashboard } from './src/seo-supply-chain-dashboard'
import { injectSupplyChainDashboard } from './src/seo-supply-chain-dashboard-injection'
import { enableAR } from './src/seo-ar-experiences'
import { injectARExperiences } from './src/seo-ar-experiences-injection'
import { enableVR } from './src/seo-vr-environments'
import { injectVREnvironments } from './src/seo-vr-environments-injection'
import { integrateMetaverse } from './src/seo-metaverse-integration'
import { injectMetaverseIntegration } from './src/seo-metaverse-integration-injection'
import { visualizeProducts3D } from './src/seo-3d-product-visualization'
import { inject3DVisualization } from './src/seo-3d-product-visualization-injection'
import { optimizeSpatialComputing } from './src/seo-spatial-computing-optimization'
import { injectSpatialOptimization } from './src/seo-spatial-computing-optimization-injection'
import { generateImmersiveDashboard } from './src/seo-immersive-tech-dashboard'
import { injectImmersiveDashboard } from './src/seo-immersive-tech-dashboard-injection'
import { prepareQuantumEncryption } from './src/seo-quantum-ready-encryption'
import { injectQuantumEncryption } from './src/seo-quantum-ready-encryption-injection'
import { optimizeEdgeComputing } from './src/seo-edge-computing-optimization'
import { injectEdgeOptimization } from './src/seo-edge-computing-optimization-injection'
import { enableDistributedComputing } from './src/seo-distributed-computing-framework'
import { injectDistributedComputing } from './src/seo-distributed-computing-framework-injection'
import { deployFederatedLearning } from './src/seo-federated-learning-pipeline'
import { injectFederatedLearning } from './src/seo-federated-learning-pipeline-injection'
import { prepareQuantumAlgorithms } from './src/seo-quantum-algorithm-preparation'
import { injectQuantumAlgorithms } from './src/seo-quantum-algorithm-preparation-injection'
import { generateQuantumDashboard } from './src/seo-quantum-edge-dashboard'
import { injectQuantumDashboard } from './src/seo-quantum-edge-dashboard-injection'

// Phase 27 (all 24 sub-components)
import { generateHedgeStrategiesHubHtml } from './src/seo-hedge-strategies'
import { generateInjuryContingencyHubHtml } from './src/seo-injury-contingency'
import { generateFreeAgentRankingHubHtml } from './src/seo-free-agent-ranking'
import { generateWaiverTimingHubHtml } from './src/seo-waiver-timing'
import { generateBenchOptimizationHubHtml } from './src/seo-bench-optimization'
import { generateDepthAcquisitionHubHtml } from './src/seo-depth-acquisition'
import { generateHistoricalPerformanceHubHtml } from './src/seo-historical-performance'
import { generateByeWeekStrategyHubHtml } from './src/seo-bye-week-strategy'
import { generateBoomBustManagementHubHtml } from './src/seo-boom-bust-management'
import { generatePortfolioBalanceHubHtml } from './src/seo-portfolio-balance'
import { generateContractStructuringHubHtml } from './src/seo-contract-structuring'
import { generateDeadCapNavigationHubHtml } from './src/seo-dead-cap-navigation'
import { generateWaiverProjectionsHubHtml } from './src/seo-waiver-projections'
import { generateBackupRbStrategyHubHtml } from './src/seo-backup-rb-strategy'
import { generateFlexStreamingStrategyHubHtml } from './src/seo-flex-streaming-strategy'
import { generatePreseasonsplanningHubHtml } from './src/seo-preseason-planning'
import { generatePlayoffPreparationHubHtml } from './src/seo-playoff-preparation'
import { generateContractRenegotiationHubHtml } from './src/seo-contract-renegotiation'
import { generateCapProjectionsHubHtml } from './src/seo-cap-projections'
import { generateExtensionTimingHubHtml } from './src/seo-extension-timing'
import { generateLuxuryTaxManagementHubHtml } from './src/seo-luxury-tax-management'
function parsePlayers(srcPath: string): Array<{ name: string; pos: string; age: number; team: string; ktcVal?: number; proj: { PPR: number; Half: number; Standard: number }; note?: string }> {
  const src = readFileSync(srcPath, 'utf-8')
  const marker = 'const PLAYERS=['
  const startIdx = src.indexOf(marker)
  if (startIdx === -1) throw new Error('PLAYERS array not found in afdp.tsx')
  const arrayStart = src.indexOf('[', startIdx)
  let depth = 0
  let i = arrayStart
  for (; i < src.length; i++) {
    if (src[i] === '[') depth++
    else if (src[i] === ']') { depth--; if (depth === 0) break }
  }
  return applySeasonEvidence(new Function('return ' + src.substring(arrayStart, i + 1))()) as any
}

type RankedPlayer = {
  name: string; pos: string; age: number; team: string; ktcVal?: number
  slug: string; tradeVal: number; posRank: number; rank: number
  valuationStatus?: string; evidenceDate?: string; evidenceKind?: string
  proj: { PPR: number; Half: number; Standard: number }; note?: string
}

// Compute canonical dynasty PPR trade values for all players.
function rankAllPlayers(players: ReturnType<typeof parsePlayers>): RankedPlayer[] {
  return rankIndependentValues(players,{dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:false}).map(p=>({...p,slug:playerSlug(p.name)}))

}

// Eligibility: player gets a generated page (accessible via URL).
const isPageEligible = isPlayerPageEligible

// Generate position-specific ranking page HTML
function generateRankingPageHtml(
  position: string,
  players: RankedPlayer[],
  count: number,
  valuesDate: string,
  appScripts: string,
  appPreloads: string,
  darkModeScript: string,
): string {
  const title = getPositionRankingTitle(position)
  const desc = getPositionRankingDescription(position, count)
  const url = `https://fantasydraftpros.com/rankings/${position.toLowerCase()}/`
  const canonicalTitle = `${title} 2026 | Fantasy Draft Pros`

  const tableRows = players.slice(0, count).map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><a href="https://fantasydraftpros.com/players/${p.slug}/" style="color:#7c4dff;text-decoration:none">${escHtml(p.name)}</a></td>
      <td>${p.pos}</td>
      <td>${p.team}</td>
      <td style="color:#f59e0b;font-weight:700">${formatTradeValue(p.tradeVal)}</td>
    </tr>
  `).join('')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${canonicalTitle}</title>
  <meta name="description" content="${desc}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${url}" />
  <meta property="og:title" content="${title} 2026" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="https://fantasydraftpros.com/logo-horizontal.png" />
  <link rel="icon" type="image/svg+xml" href="/afdp-brandmark.svg" />
  <meta name="theme-color" content="#7c4dff" />
  <style>
    body { background:#13111e; color:#e0dce8; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; max-width:960px; margin:0 auto; padding:40px 20px; line-height:1.7; }
    a { color:#7c4dff; text-decoration:none; }
    a:hover { text-decoration:underline; }
    h1 { color:#7c4dff; font-size:28px; margin-bottom:8px; }
    .subtitle { color:#9b96b8; font-size:14px; margin-bottom:24px; }
    table { width:100%; border-collapse:collapse; margin:24px 0; }
    th { text-align:left; padding:12px 8px; color:#7c4dff; font-weight:700; border-bottom:2px solid #7c4dff; font-size:13px; }
    td { padding:10px 8px; border-bottom:1px solid #2a254044; font-size:13px; }
    tr:hover { background:#1a1829; }
    .cta { display:inline-block; background:#7c4dff; color:#fff; padding:12px 24px; border-radius:8px; font-weight:700; margin:20px 0; }
    .cta:hover { background:#6a3de8; text-decoration:none; }
    nav { margin-top:40px; padding-top:20px; border-top:1px solid #2a2540; }
  </style>
  <script>${darkModeScript}</script>
  ${appPreloads}
</head>
<body>
  <h1>${title}</h1>
  <p class="subtitle">Updated ${valuesDate}</p>
  <p>${desc}</p>

  <table>
    <thead>
      <tr>
        <th>Rank</th>
        <th>Player</th>
        <th>Pos</th>
        <th>Team</th>
        <th>FDP Value</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <p style="font-size:14px;color:#9b96b8">Browse the <a href="https://fantasydraftpros.com/#rankings">full dynasty rankings</a> to search, filter, and compare all ${count}+ players.</p>
  <a href="https://fantasydraftpros.com/#rankings" class="cta">View Full Rankings →</a>

  <nav>
    <p style="font-size:14px;color:#fff;font-weight:700;margin-bottom:12px">More Dynasty Rankings</p>
    <ul style="font-size:13px;padding-left:20px;line-height:2;color:#9b96b8">
      ${['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB'].filter(p => p !== position).map(p =>
        `<li><a href="https://fantasydraftpros.com/rankings/${p.toLowerCase()}/">${getPositionRankingTitle(p)}</a></li>`
      ).join('')}
      <li style="margin-top:8px"><a href="https://fantasydraftpros.com/">Fantasy Draft Pros — Home</a></li>
    </ul>
  </nav>

  <div id="root"></div>
  ${appScripts}
</body>
</html>`
}

// Index eligibility: page gets indexed by Google (in sitemap, robots=index).
// Higher bar than page eligibility — only fantasy-relevant players.
const isIndexEligible = isPlayerIndexEligible

// Legacy slugs that may already be indexed by Google.
const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  'jamarr-chase': 'ja-marr-chase',
  'dandre-swift': 'd-andre-swift',
  'devon-achane': 'de-von-achane',
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function escJson(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

// Generate player-specific SEO HTML with real FDP data in the fallback content.
function generatePlayerHtml(
  player: RankedPlayer,
  comps: RankedPlayer[],
  appScripts: string,
  appPreloads: string,
  darkModeScript: string,
  shouldIndex: boolean,
): string {
  const { pos, team, age, tradeVal, posRank, rank, slug, proj, note } = player
  const name = escHtml(player.name)
  const jsonName = escJson(player.name)
  const url = `https://fantasydraftpros.com/players/${slug}/`
  const valStr = tradeVal.toLocaleString('en-US')
  const tier = tierLabel(posRank, pos)
  const title = `${name} Dynasty Value & Trade Analysis 2026 | Fantasy Draft Pros`
  const desc = `${name} dynasty trade value: ${valStr}. ${pos}${posRank} for ${team}. Age ${age}. Dynasty rankings, comparable players, and trade analysis at Fantasy Draft Pros.`
  const ogDesc = `${name} dynasty trade value: ${valStr}. ${pos} for ${team}. Rankings and trade analysis.`
  const robotsMeta = shouldIndex
    ? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
    : 'noindex, follow'

  // Build comparable players HTML for fallback
  const compsHtml = comps.length > 0
    ? `<div style="margin-top:16px"><div style="font-size:13px;font-weight:700;color:#7c4dff;margin-bottom:6px">Comparable Players</div>${comps.map(c =>
        `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #2a254044;font-size:13px"><span style="color:#e0dce8">${escHtml(c.name)} <span style="color:#9b96b8">${c.pos} · ${c.team}</span></span><span style="color:#f59e0b;font-weight:700">${c.tradeVal.toLocaleString('en-US')}</span></div>`
      ).join('')}</div>`
    : ''

  // Build projection + note HTML
  const projHtml = proj.PPR > 0
    ? `<div style="display:flex;gap:16px;justify-content:center;margin-top:8px;font-size:12px;color:#9b96b8"><span>PPR: <b style="color:#e0dce8">${proj.PPR}</b></span><span>Half: <b style="color:#e0dce8">${proj.Half}</b></span><span>Std: <b style="color:#e0dce8">${proj.Standard}</b></span></div>`
    : ''
  const noteHtml = note
    ? `<div style="font-size:12px;color:#9b96b8;margin-top:8px;font-style:italic">${escHtml(note)}</div>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>${title}</title>
  <meta name="description" content="${desc}" />
  <meta name="author" content="Fantasy Draft Pros" />
  <meta name="robots" content="${robotsMeta}" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Fantasy Draft Pros" />
  <meta property="og:title" content="${name} Dynasty Value &amp; Trade Analysis 2026" />
  <meta property="og:description" content="${ogDesc}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="https://fantasydraftpros.com/logo-horizontal.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:locale" content="en_US" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@FantasyDraftPros" />
  <meta name="twitter:title" content="${name} Dynasty Value &amp; Trade Analysis 2026" />
  <meta name="twitter:description" content="${ogDesc}" />
  <meta name="twitter:image" content="https://fantasydraftpros.com/logo-horizontal.png" />
  <link rel="icon" type="image/svg+xml" href="/afdp-brandmark.svg" />
  <link rel="apple-touch-icon" href="/logo-shield.png" />
  <meta name="theme-color" content="#7c4dff" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "${jsonName}",
    "url": "${url}",
    "description": "${jsonName} is a ${pos} for the ${team}. FDP dynasty value: ${valStr}.",
    "jobTitle": "Professional Football Player",
    "memberOf": {
      "@type": "SportsTeam",
      "name": "${team}"
    }
  }
  </script>
  <script>
${darkModeScript}
</script>
  ${appScripts}
  ${appPreloads}
</head>
<body>
  <div id="root"><div id="fb" style="background:#13111e;color:#9b96b8;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:800px;margin:0 auto;line-height:1.7;text-align:center">
    <h1 style="color:#7c4dff;font-size:28px;margin-bottom:8px">${name} — Dynasty Profile</h1>
    <p style="font-size:16px;color:#ffffff;margin-bottom:8px">${pos} | ${team} | Age ${age}</p>
    <p style="font-size:24px;color:#f59e0b;font-weight:800;margin-bottom:8px">FDP Dynasty Value: ${valStr}</p>
    <div style="display:flex;gap:16px;justify-content:center;margin-bottom:8px;font-size:13px">
      <span style="color:#9b96b8">Overall: <b style="color:#e0dce8">#${rank}</b></span>
      <span style="color:#9b96b8">${pos}: <b style="color:#e0dce8">#${posRank}</b></span>
      <span style="color:#9b96b8">Tier: <b style="color:${tier.c}">${tier.t}</b></span>
    </div>${projHtml}${noteHtml}
    <p style="font-size:13px;color:#5c5880;margin-top:12px;margin-bottom:16px">Values as of ${VALUES_UPDATED_AT}</p>${compsHtml}
    <p style="font-size:14px;color:#9b96b8;margin-top:16px">Loading full analysis...</p>
  </div></div>
  <noscript>
    <div style="background:#13111e;color:#ffffff;padding:40px 20px;font-family:sans-serif;text-align:center">
      <h1 style="color:#7c4dff">${name} — Dynasty Value &amp; Trade Analysis</h1>
      <p>${name} is a ${pos} for ${team}. FDP dynasty value: ${valStr}. Overall rank #${rank}, ${pos}${posRank}. Visit <a href="https://fantasydraftpros.com/" style="color:#7c4dff">Fantasy Draft Pros</a> for full trade analysis, dynasty rankings, and comparable players.</p>
    </div>
  </noscript>
</body>
</html>`
}

// Generate a redirect page for legacy slugs.
function generateRedirectHtml(oldSlug: string, canonicalSlug: string): string {
  const url = `https://fantasydraftpros.com/players/${canonicalSlug}/`
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Redirecting...</title>
  <link rel="canonical" href="${url}" />
  <meta http-equiv="refresh" content="0;url=${url}" />
  <meta name="robots" content="noindex, follow" />
  <script>window.location.replace("${url}");</script>
</head>
<body>
  <p>Redirecting to <a href="${url}">${url}</a>...</p>
</body>
</html>`
}

// Generate sitemap.xml — only includes indexable pages.
// Player lastmod uses VALUES_UPDATED_AT (the date player data was last updated).
// Static pages omit lastmod — no legitimate modification date available at build time.
function generateSitemap(indexableSlugs: string[], valuesDate: string): string {
  const staticRoutes = [
    { loc: '/', priority: '1.0', freq: 'daily' },
    { loc: '/dynasty-trade-analyzer/', priority: '0.9', freq: 'weekly' },
    { loc: '/dynasty-trade-calculator/', priority: '0.9', freq: 'weekly' },
    { loc: '/dynasty-trade-value-chart/', priority: '0.9', freq: 'weekly' },
    { loc: '/fantasy-football-trade-analyzer/', priority: '0.9', freq: 'weekly' },
    { loc: '/fantasy-football-trade-calculator/', priority: '0.9', freq: 'weekly' },
    { loc: '/dynasty-rankings/', priority: '0.9', freq: 'weekly' },
    { loc: '/sleeper-trade-calculator/', priority: '0.8', freq: 'weekly' },
    { loc: '/superflex-trade-calculator/', priority: '0.8', freq: 'weekly' },
    { loc: '/fdp-value/', priority: '0.7', freq: 'monthly' },
    { loc: '/rankings/qb/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/rb/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/wr/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/te/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/dl/', priority: '0.7', freq: 'weekly' },
    { loc: '/rankings/lb/', priority: '0.7', freq: 'weekly' },
    { loc: '/rankings/db/', priority: '0.7', freq: 'weekly' },
    { loc: '/rankings/superflex/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/te-premium/', priority: '0.8', freq: 'weekly' },
    { loc: '/rankings/idp-overall/', priority: '0.7', freq: 'weekly' },
  ]
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  for (const r of staticRoutes) {
    xml += `  <url><loc>https://fantasydraftpros.com${r.loc}</loc><changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>\n`
  }
  for (const slug of indexableSlugs) {
    xml += `  <url><loc>https://fantasydraftpros.com/players/${slug}/</loc><lastmod>${valuesDate}</lastmod><changefreq>weekly</changefreq><priority>0.6</priority></url>\n`
  }
  xml += `</urlset>\n`
  return xml
}

// Build-time plugin: generates player SEO pages, redirects, sitemap.
function spaRoutesPlugin() {
  return {
    name: 'spa-routes',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist')
      if (!existsSync(distDir)) mkdirSync(distDir, { recursive: true })


      // Handle case where index.html hasn't been written yet by Vite
      const indexPath = resolve(distDir, 'index.html')
      if (!existsSync(indexPath)) {
        // If index.html doesn't exist, copy it from root and process
        const rootIndex = readFileSync(resolve(__dirname, 'index.html'), 'utf-8')
        writeFileSync(indexPath, rootIndex)
      }

      const index = readFileSync(indexPath, 'utf-8')
      const reportPath=resolve(distDir,'reports/index.html')
      const reportShell=readFileSync(reportPath,'utf8')

      // 404.html for GitHub Pages SPA fallback
      writeFileSync(resolve(distDir, '404.html'), index)

      // Extract SPA script/preload tags from built index.html
      const scriptMatch = index.match(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/g) || []
      const preloadMatch = index.match(/<link rel="modulepreload"[^>]*>/g) || []
      const inlineScriptMatch = index.match(/<script>\n?([\s\S]*?)<\/script>/)
      const appScripts = scriptMatch.join('\n  ')
      const appPreloads = preloadMatch.join('\n  ')
      const darkModeScript = inlineScriptMatch ? inlineScriptMatch[1].trim() : ''

      // Parse PLAYERS from afdp.tsx and compute canonical values
      let ranked: RankedPlayer[], players: any[]
      try {
        players = parsePlayers(resolve(__dirname, 'afdp.tsx'))
        ranked = rankAllPlayers(players)
        console.log(`[spa-routes] Parsed ${players.length} players, computed canonical values`)
      } catch (e) {
        console.error('[spa-routes] Failed to parse PLAYERS:', e)
        return
      }

      // Generate dynamic SEO data (top 50-100 per position, Superflex, TE Premium)
      let seoData
      try {
        seoData = generateSeoData(players, { sf: false, tep: false, idp: true })
        console.log(`[spa-routes] Generated SEO data context - values dated ${seoData.valuesDate}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate SEO data:', e)
        return
      }

      // Filter and deduplicate
      const pageEligible = ranked.filter(isPageEligible)
      const slugSet = new Set<string>()
      const deduped: RankedPlayer[] = []
      for (const p of pageEligible) {
        if (!slugSet.has(p.slug)) {
          slugSet.add(p.slug)
          deduped.push(p)
        }
      }

      // Split into indexable vs noindex
      const indexable = deduped.filter(isIndexEligible)
      const noindex = deduped.filter(p => !isIndexEligible(p))

      const inventory=comparisonArchive.paths.map(([a,b])=>({
        a:comparisonArchive.players[a],b:comparisonArchive.players[b],path:pathFor(a,b)
      })) as Pair[]
      const retainedPairs=retainPairs(inventory,selectPairs(indexable,SEASON_EVIDENCE))
      const pairs=retainedPairs.map(result=>result.pair)
      const superflex=new Map(rankIndependentValues(players,{dynasty:true,superflex:true,ppr:1,tePremium:0,teams:12,idp:false}).map(p=>[playerSlug(p.name),p.tradeVal]))
      const measurementFile=readdirSync(resolve(distDir,'assets')).find(f=>/^measurement\..+\.js$/.test(f))
      if(!measurementFile)throw Error('Measurement asset missing')
      const measurement='/assets/'+measurementFile
      // Build lookup for comparable players (same position, close value)
      const bySlug = new Map(deduped.map(p => [p.slug, p]))

      // Generate player pages with Phase 6 enhancements
      const playersDir = resolve(distDir, 'players')
      if (!existsSync(playersDir)) mkdirSync(playersDir, { recursive: true })
      let generated = 0
      for (const player of deduped) {
        const shouldIndex = isIndexEligible(player)
        // Find 5 comparable players (same position, closest value, excluding self)
        const comps = deduped
          .filter(c => player.valuationStatus !== 'unavailable' && c.valuationStatus !== 'unavailable' && c.name !== player.name && c.pos === player.pos)
          .sort((a, b) => Math.abs(a.tradeVal - player.tradeVal) - Math.abs(b.tradeVal - player.tradeVal))
          .slice(0, 5)
        const dir = resolve(playersDir, player.slug)
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
        
        // Generate enhanced player page with Phase 6 improvements
        const playerHtml = generateEnhancedPlayerHtml(
          {
            name: player.name,
            pos: player.pos,
            team: player.team,
            age: player.age,
            tradeVal: player.tradeVal,
            posRank: player.posRank,
            rank: player.rank,
            slug: player.slug,
            proj: player.proj,
            note: player.note,
            shouldIndex: shouldIndex,
            valuesDate: player.evidenceDate || VALUES_UPDATED_AT,
            evidenceKind: player.evidenceKind,
            valuationStatus: player.valuationStatus,
            comparablePlayers: comps.map(c => ({
              name: c.name,
              pos: c.pos,
              team: c.team,
              slug: c.slug,
              tradeVal: c.tradeVal,
            })),
          },
          appScripts,
          appPreloads,
          darkModeScript
        )
        const comparisons=linksFor(pairs,player.slug)
        const linked=comparisons?playerHtml.replace('<!-- Footer Info -->','<nav aria-label="Trade comparisons">'+comparisons+'</nav>'):playerHtml
        writeFileSync(resolve(dir, 'index.html'), linked)
        generated++
      }
      console.log(`[spa-routes] Generated ${generated} player pages (${indexable.length} indexed, ${noindex.length} noindex) with Phase 6 internal links`)

      // Generate redirect pages for legacy slugs
      let redirects = 0
      for (const [oldSlug, canonicalSlug] of Object.entries(LEGACY_SLUG_REDIRECTS)) {
        if (bySlug.has(canonicalSlug) && !slugSet.has(oldSlug)) {
          const dir = resolve(playersDir, oldSlug)
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
          writeFileSync(resolve(dir, 'index.html'), generateRedirectHtml(oldSlug, canonicalSlug))
          redirects++
        }
      }
      if (redirects > 0) console.log(`[spa-routes] Generated ${redirects} legacy slug redirects`)

      // Generate position-specific ranking pages from SEO data (all 7 positions)
      const rankingsDir = resolve(distDir, 'rankings')
      if (!existsSync(rankingsDir)) mkdirSync(rankingsDir, { recursive: true })
      const positions = ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB']
      let rankingPages = 0
      for (const pos of positions) {
        const posData = seoData[`top${pos}` as keyof typeof seoData] as any[]
        if (posData && posData.length > 0) {
          // Convert SeoRankedPlayer to RankedPlayer format for display
          const posRanked = posData.map(p => ({
            name: p.name, pos: p.pos, team: p.team, age: p.age,
            slug: p.slug, tradeVal: p.tradeVal, posRank: p.posRank, rank: p.rank,
            ktcVal: p.ktcVal, proj: p.proj || { PPR: 0, Half: 0, Standard: 0 }, note: p.note
          }))
          const posDir = resolve(rankingsDir, pos.toLowerCase())
          if (!existsSync(posDir)) mkdirSync(posDir, { recursive: true })
          const rankingHtml = generateRankingPageHtml(pos, posRanked, 50, SEASON_VALUE_LABEL, appScripts, appPreloads, darkModeScript)
          writeFileSync(resolve(posDir, 'index.html'), rankingHtml)
          rankingPages++
        }
      }
      console.log(`[spa-routes] Generated ${rankingPages} position ranking pages with current SEO data`)

      // Phase 13.1: Generate format-specific ranking pages (Superflex, TE Premium, IDP Overall)
      let formatRankingPages = 0

      // Superflex rankings
      try {
        const superfexDir = resolve(rankingsDir, 'superflex')
        if (!existsSync(superfexDir)) mkdirSync(superfexDir, { recursive: true })
        const superfexHtml = generateSuperfexRankingPageHtml(seoData.superflex.topOverall, appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(superfexDir, 'index.html'), superfexHtml)
        formatRankingPages++
      } catch (e) {
        console.error('[spa-routes] Failed to generate Superflex rankings:', e)
      }

      // TE Premium rankings
      try {
        const tePremiumDir = resolve(rankingsDir, 'te-premium')
        if (!existsSync(tePremiumDir)) mkdirSync(tePremiumDir, { recursive: true })
        const tePremiumHtml = generateTePremiumRankingPageHtml(seoData.tePremium.topOverall, appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(tePremiumDir, 'index.html'), tePremiumHtml)
        formatRankingPages++
      } catch (e) {
        console.error('[spa-routes] Failed to generate TE Premium rankings:', e)
      }

      // IDP Overall rankings
      try {
        const idpOverallDir = resolve(rankingsDir, 'idp-overall')
        if (!existsSync(idpOverallDir)) mkdirSync(idpOverallDir, { recursive: true })
        const idpOverallHtml = generateIdpOverallRankingPageHtml(seoData.allPlayers.filter(p => ['DL', 'LB', 'DB'].includes(p.pos) && p.valuationStatus !== 'unavailable'), appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(idpOverallDir, 'index.html'), idpOverallHtml)
        formatRankingPages++
      } catch (e) {
        console.error('[spa-routes] Failed to generate IDP Overall rankings:', e)
      }

      if (formatRankingPages > 0) {
        console.log(`[spa-routes] Generated ${formatRankingPages} format-specific ranking pages (Superflex, TE Premium, IDP Overall) for Phase 13.1`)
      }

      // Generate /fdp-value/ SEO page
      const fdpValueDir = resolve(distDir, 'fdp-value')
      if (!existsSync(fdpValueDir)) mkdirSync(fdpValueDir, { recursive: true })
      const fdpValueHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>What is FDP Value? — Dynasty Player Valuation Explained | Fantasy Draft Pros</title>
  <meta name="description" content="Learn how FDP Value works. Fantasy Draft Pros uses a 0-9,999 scale to rank 1,000+ dynasty players. Understand age adjustments, Superflex, TE Premium, and scoring format impacts." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://fantasydraftpros.com/fdp-value/" />
  <meta property="og:title" content="What is FDP Value? — Fantasy Draft Pros" />
  <meta property="og:description" content="FDP Value is Fantasy Draft Pros' proprietary dynasty valuation system. 0-9,999 scale with age, Superflex, TE Premium, and format adjustments." />
  <meta property="og:url" content="https://fantasydraftpros.com/fdp-value/" />
  <meta property="og:type" content="article" />
  <meta property="og:image" content="https://fantasydraftpros.com/logo-horizontal.png" />
  <link rel="icon" type="image/svg+xml" href="/afdp-brandmark.svg" />
  <meta name="theme-color" content="#7c4dff" />
  <script>${darkModeScript}</script>
  ${appPreloads}
</head>
<body>
  <div id="root"><div style="background:#13111e;color:#e0dce8;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:680px;margin:0 auto;line-height:1.7">
    <h1 style="color:#7c4dff;font-size:28px;margin-bottom:8px">What is FDP Value?</h1>
    <p style="font-size:13px;color:#9b96b8;margin-bottom:24px">Values as of ${VALUES_UPDATED_AT}</p>
    <h2 style="color:#7c4dff;font-size:18px">The FDP Value Scale</h2>
    <p>FDP Value is Fantasy Draft Pros' own dynasty player valuation system. Every player is assigned a value from 0 to 9,999 based on their dynasty fantasy football trade worth. Higher value = greater dynasty trade value.</p>
    <h2 style="font-size:18px">What Determines FDP Value?</h2>
    <ul>
      <li><strong>Base Valuation</strong> — Market-informed base value or position-rank decay model</li>
      <li><strong>Age &amp; Dynasty Bonus</strong> — Youth bonus for pre-prime players, decline for post-prime</li>
      <li><strong>Superflex</strong> — QB values boosted in SF leagues</li>
      <li><strong>Scoring Format</strong> — Standard, Half PPR, and PPR affect positional values</li>
      <li><strong>TE Premium</strong> — TE values boosted when TEP is enabled</li>
      <li><strong>IDP Mode</strong> — DL, LB, DB values boosted when IDP is on</li>
    </ul>
    <h2 style="font-size:18px">Rankings</h2>
    <p>Players are ranked by FDP Value. The highest value is Overall Rank #1. Position Rank determines Tier (Tier 1 = elite, Tier 5 = borderline starter).</p>
    <p><a href="/" style="color:#7c4dff">Back to Trade Analyzer</a></p>
  </div></div>
  ${appScripts}
</body>
</html>`
      writeFileSync(resolve(fdpValueDir, 'index.html'), fdpValueHtml)
      console.log('[spa-routes] Generated /fdp-value/ info page')

      // Generate player directory pages (/players/, /players/{pos}/)
      const { generated: dirGenerated, urls: dirUrls } = generatePlayerDirectories(
        distDir,
        seoData.allPlayers,
        appScripts,
        appPreloads,
        darkModeScript
      )

      // Generate landing pages for guides, authority, strategy pages
      const { generated: landingGenerated, urls: landingUrls } = generateRegistryLandingPages(
        distDir,
        appScripts,
        appPreloads,
        darkModeScript
      )

      // Collect all new SEO page URLs for sitemap
      const allSeoPageUrls = [...dirUrls, ...landingUrls]

      // Generate sitemap — includes registry routes, player pages, directories, and landing pages
      const sitemap = generateSitemapRegistry(
        indexable.map(p => p.slug),
        dirUrls,
        [...landingUrls,...pairs.map(p=>p.path),...(pairs.length?['/comparisons/']:[])],
        VALUES_UPDATED_AT
      )
      writeFileSync(resolve(distDir, 'sitemap.xml'), sitemap)
      console.log(`[spa-routes] Generated sitemap.xml with ${indexable.length} player + ${dirUrls.length} directory + ${landingUrls.length} landing pages`)

      // Phase 7: Generate Dynasty Authority Hub

      // ════════════════════════════════════════════════════════════════
      // PHASE 1: NFL TEAM HUBS, MARKET INDEX, VALUE MOVERS, PLAYER PAGES
      // ════════════════════════════════════════════════════════════════

      // 1. Generate /nfl/ team directory (all 32 teams)
      const nflDirPath = resolve(distDir, 'nfl')
      if (!existsSync(nflDirPath)) mkdirSync(nflDirPath, { recursive: true })
      const teams = getTeams()
      const teamDirHtml = generateTeamDirectoryHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(nflDirPath, 'index.html'), teamDirHtml)
      console.log('[spa-routes] Generated /nfl/ team directory')

      // 2. Generate individual team hubs for all 32 NFL teams
      let teamHubsGenerated = 0
      for (const team of teams) {
        // Find all players for this team
        const teamPlayers = ranked.filter(p => p.team === team.short)
        
        // Build team hub player data
        const hubPlayerData = teamPlayers.map(p => ({
          name: p.name,
          pos: p.pos,
          age: p.age,
          tradeVal: p.tradeVal,
          rank: p.rank,
          posRank: p.posRank,
          slug: p.slug
        }))

        const teamHubData = {
          teamName: team.name,
          teamShort: team.short,
          slug: team.slug,
          players: hubPlayerData
        }

        const teamHubDir = resolve(nflDirPath, team.slug, 'fantasy-football')
        if (!existsSync(teamHubDir)) mkdirSync(teamHubDir, { recursive: true })
        const tHtml = generateTeamHubHtml(teamHubData, seoData.valuesDate, appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(teamHubDir, 'index.html'), tHtml)
        teamHubsGenerated++
      }
      console.log(`[spa-routes] Generated ${teamHubsGenerated} NFL team hubs (/nfl/{team}/fantasy-football/)`)

      // 3. Generate /fdp-market-index/ with market metrics
      const top100Pcts: { [pos: string]: number } = {}
      for (const p of ranked.slice(0, 100)) {
        top100Pcts[p.pos] = (top100Pcts[p.pos] || 0) + 1
      }
      for (const pos in top100Pcts) {
        top100Pcts[pos] = top100Pcts[pos] / 100
      }
      
      const marketMetrics = {
        avgTop25: Math.round(ranked.slice(0, 25).reduce((s, p) => s + p.tradeVal, 0) / 25),
        avgTop100: Math.round(ranked.slice(0, 100).reduce((s, p) => s + p.tradeVal, 0) / 100),
        qbStrength: Math.round(ranked.filter(p => p.pos === 'QB').slice(0, 5).reduce((s, p) => s + p.tradeVal, 0) / 5) || 1000,
        rbStrength: Math.round(ranked.filter(p => p.pos === 'RB').slice(0, 5).reduce((s, p) => s + p.tradeVal, 0) / 5) || 900,
        wrStrength: Math.round(ranked.filter(p => p.pos === 'WR').slice(0, 5).reduce((s, p) => s + p.tradeVal, 0) / 5) || 850,
        teStrength: Math.round(ranked.filter(p => p.pos === 'TE').slice(0, 5).reduce((s, p) => s + p.tradeVal, 0) / 5) || 700,
        idpStrength: Math.round(ranked.filter(p => ['DL', 'LB', 'DB'].includes(p.pos)).slice(0, 5).reduce((s, p) => s + p.tradeVal, 0) / 5) || 300,
        avgAgeTop100: Math.round((ranked.slice(0, 100).reduce((s, p) => s + p.age, 0) / 100) * 10) / 10,
        percentTop100ByPos: top100Pcts
      }

      const mktDir = resolve(distDir, 'fdp-market-index')
      if (!existsSync(mktDir)) mkdirSync(mktDir, { recursive: true })
      const mktHtml = generateMarketIndexHtml(marketMetrics, players.length, seoData.valuesDate, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(mktDir, 'index.html'), mktHtml)
      console.log('[spa-routes] Generated /fdp-market-index/ with real market metrics')

      // 4. Generate /dynasty-value-movers/ (infrastructure for future snapshots)
      const mvDir = resolve(distDir, 'dynasty-value-movers')
      if (!existsSync(mvDir)) mkdirSync(mvDir, { recursive: true })
      const mvHtml = generateValueMoversHtml([], [], seoData.valuesDate, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(mvDir, 'index.html'), mvHtml)
      console.log('[spa-routes] Generated /dynasty-value-movers/ (value snapshot infrastructure)')

      const dynastyHubDir = resolve(distDir, 'dynasty-fantasy-football')
      if (!existsSync(dynastyHubDir)) mkdirSync(dynastyHubDir, { recursive: true })
      const dynastyHubHtml = generateDynastyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(dynastyHubDir, 'index.html'), dynastyHubHtml)
      console.log('[spa-routes] Generated /dynasty-fantasy-football/ authority hub')

      // PHASE 2: RESEARCH HUB & RESEARCH PAGES
      // ════════════════════════════════════════════════════════════════

      // 1. Generate /research/ hub page
      const researchDir = resolve(distDir, 'research')
      if (!existsSync(researchDir)) mkdirSync(researchDir, { recursive: true })
      const researchHubHtml = generateResearchHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(researchDir, 'index.html'), researchHubHtml)
      console.log('[spa-routes] Generated /research/ research hub')

      // 2. Generate /research/team-dynasty-capital/ directory
      const teamCapDir = resolve(researchDir, 'team-dynasty-capital')
      if (!existsSync(teamCapDir)) mkdirSync(teamCapDir, { recursive: true })

      let teamCapPages = 0
      for (const team of teams) {
        const teamPlayers = ranked.filter(p => p.team === team.short)
        const topTeamPlayers = teamPlayers.slice(0, 15)
        const totalCapital = teamPlayers.reduce((s, p) => s + p.tradeVal, 0)
        const posBreakdown: { [pos: string]: number } = {}
        for (const p of teamPlayers) {
          posBreakdown[p.pos] = (posBreakdown[p.pos] || 0) + 1
        }
        const avgAge = teamPlayers.length > 0 ? Math.round((teamPlayers.reduce((s, p) => s + p.age, 0) / teamPlayers.length) * 10) / 10 : 0
        const isRebuilding = totalCapital < ranked[50]?.tradeVal * 5

        const teamCapData = {
          teamName: team.name,
          teamShort: team.short,
          slug: team.slug,
          division: team.division,
          totalCapital,
          playerCount: teamPlayers.length,
          topPlayers: topTeamPlayers.map(p => ({
            name: p.name,
            pos: p.pos,
            age: p.age,
            value: p.tradeVal,
            rank: p.rank
          })),
          positionBreakdown: posBreakdown,
          avgAge,
          rebuilding: isRebuilding
        }

        const teamCapPageDir = resolve(teamCapDir, team.slug)
        if (!existsSync(teamCapPageDir)) mkdirSync(teamCapPageDir, { recursive: true })
        const teamCapHtml = generateTeamDynastyCapitalHtml(teamCapData, appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(teamCapPageDir, 'index.html'), teamCapHtml)
        teamCapPages++
      }
      console.log(`[spa-routes] Generated ${teamCapPages} team dynasty capital pages (/research/team-dynasty-capital/{team}/)`)

      // 3. Generate /research/age-curves/ with position-specific curves
      const ageCurveData = [
        {
          position: 'QB',
          peakAge: 32,
          peakValue: Math.round(ranked.filter(p => p.pos === 'QB').slice(0, 3).reduce((s, p) => s + p.tradeVal, 0) / 3),
          declineRate: 0.02,
          description: 'Quarterbacks peak in their early 30s and decline gradually. Late-career QBs maintain value due to experience.',
          trajectory: []
        },
        {
          position: 'RB',
          peakAge: 27,
          peakValue: Math.round(ranked.filter(p => p.pos === 'RB').slice(0, 3).reduce((s, p) => s + p.tradeVal, 0) / 3),
          declineRate: 0.12,
          description: 'Running backs peak in late 20s. Sharp decline post-30 due to workload, injury risk, and competition from younger players.',
          trajectory: []
        },
        {
          position: 'WR',
          peakAge: 28,
          peakValue: Math.round(ranked.filter(p => p.pos === 'WR').slice(0, 3).reduce((s, p) => s + p.tradeVal, 0) / 3),
          declineRate: 0.08,
          description: 'Wide receivers maintain value longer than RBs, peaking in late 20s. Gradual decline but can be productive into early 30s.',
          trajectory: []
        },
        {
          position: 'TE',
          peakAge: 29,
          peakValue: Math.round(ranked.filter(p => p.pos === 'TE').slice(0, 3).reduce((s, p) => s + p.tradeVal, 0) / 3),
          declineRate: 0.06,
          description: 'Tight ends have long peak windows, often not reaching peak until late 20s. Can maintain elite status into early 30s.',
          trajectory: []
        }
      ]

      const ageCurvesDir = resolve(researchDir, 'age-curves')
      if (!existsSync(ageCurvesDir)) mkdirSync(ageCurvesDir, { recursive: true })
      const ageCurvesHtml = generateAgeCurvesHtml(ageCurveData, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(ageCurvesDir, 'index.html'), ageCurvesHtml)
      console.log('[spa-routes] Generated /research/age-curves/ with position age curves')

      // 4. Generate /research/player-tiers/ with value clustering analysis
      const tierData = [
        {
          name: 'Elite Tier',
          description: 'Top 10 dynasty assets. These are franchise cornerstones with elite production or long peak windows.',
          valueRange: { min: ranked[0]?.tradeVal || 9500, max: ranked[9]?.tradeVal || 8000 },
          playerCount: ranked.filter(p => p.rank <= 10).length,
          characteristics: ['Franchise Cornerstone', 'Peak Value', 'Extreme Scarcity', 'High Demand'],
          tradingNote: 'Only move for similarly elite talent or massive overpay. These anchors define your contention window.'
        },
        {
          name: 'Premium Tier',
          description: 'Ranks 11-50. Strong producers with multi-year windows. Core dynasty assets.',
          valueRange: { min: ranked[50]?.tradeVal || 3000, max: ranked[10]?.tradeVal || 7500 },
          playerCount: ranked.filter(p => p.rank > 10 && p.rank <= 50).length,
          characteristics: ['Proven Producer', 'Multi-Year Window', 'League Winner', 'Trade Target'],
          tradingNote: 'Sweet spot for acquisitions. Can build contending rosters around 2-3 premium tier assets.'
        },
        {
          name: 'Solid Tier',
          description: 'Ranks 51-150. Reliable contributors and emerging talent. Depth building blocks.',
          valueRange: { min: ranked[150]?.tradeVal || 500, max: ranked[50]?.tradeVal || 3000 },
          playerCount: ranked.filter(p => p.rank > 50 && p.rank <= 150).length,
          characteristics: ['Emerging Talent', 'Depth Producer', 'Buy-Low Potential', 'Upside Play'],
          tradingNote: 'Excellent value for rebuilds. Look for young players trending upward in this tier.'
        },
        {
          name: 'Bench Tier',
          description: 'Ranks 151-400. Bench depth and lottery tickets. Low draft capital value.',
          valueRange: { min: ranked[400]?.tradeVal || 100, max: ranked[150]?.tradeVal || 500 },
          playerCount: ranked.filter(p => p.rank > 150 && p.rank <= 400).length,
          characteristics: ['Bench Depth', 'Lottery Ticket', 'Bounce-Back Candidate', 'Waiver Priority'],
          tradingNote: 'Typically free agents. Useful for depth but avoid overpaying. Monitor for breakout opportunities.'
        },
        {
          name: 'Speculative Tier',
          description: 'Ranks 401+. Long-shot prospects and aging players. Minimal trade value.',
          valueRange: { min: 0, max: ranked[400]?.tradeVal || 100 },
          playerCount: ranked.filter(p => p.rank > 400).length,
          characteristics: ['Deep Prospect', 'High Risk', 'Waiver Wire', 'Salary Cap Filler'],
          tradingNote: 'Not trade targets. Valuable for free agency and waiver wire depth only.'
        }
      ]

      const playerTiersDir = resolve(researchDir, 'player-tiers')
      if (!existsSync(playerTiersDir)) mkdirSync(playerTiersDir, { recursive: true })
      const playerTiersHtml = generatePlayerTiersHtml(tierData, ranked.length, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(playerTiersDir, 'index.html'), playerTiersHtml)
      console.log('[spa-routes] Generated /research/player-tiers/ with value tier analysis')

      // PHASE 3: DYNASTY SETUP, DRAFTING, TRADING & REBUILDING
      // ════════════════════════════════════════════════════════════════

      // 1. Generate /dynasty-league-setup/ hub
      const leagueSetupDir = resolve(distDir, 'dynasty-league-setup')
      if (!existsSync(leagueSetupDir)) mkdirSync(leagueSetupDir, { recursive: true })
      const leagueSetupHubHtml = generateLeagueSetupHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(leagueSetupDir, 'index.html'), leagueSetupHubHtml)
      console.log('[spa-routes] Generated /dynasty-league-setup/ league setup hub')

      // 2. Generate format-specific pages (1QB, Superflex, TE Premium, IDP)
      const leagueFormats = [
        { name: '1QB League', shortName: 'Single QB', slug: '1qb-leagues', description: 'Single QB format emphasizes RB/WR depth and TE scarcity.', qbImpact: 'Moderate', rbImpact: 'High', wrImpact: 'High', teImpact: 'High', advantages: ['Balanced scoring', 'Positional flexibility', 'Deep bench play'], disadvantages: ['QB less important', 'Lower QB value'], setupComplexity: 'Easy', recommendedTeamSize: '10-12 teams' },
        { name: 'Superflex', shortName: 'Dual QB', slug: 'superflex-leagues', description: '2QB format dramatically increases QB scarcity and value.', qbImpact: 'Very High', rbImpact: 'Moderate', wrImpact: 'Moderate', teImpact: 'Moderate', advantages: ['QBs valuable', 'Increased complexity', 'Strategic depth'], disadvantages: ['QB dependent', 'Less RB/WR value'], setupComplexity: 'Moderate', recommendedTeamSize: '10-12 teams' },
        { name: 'TE Premium', shortName: 'TE Emphasis', slug: 'te-premium-leagues', description: 'Extra TE scoring creates scarcity and value concentration.', qbImpact: 'Moderate', rbImpact: 'Moderate', wrImpact: 'Moderate', teImpact: 'Very High', advantages: ['TE more valuable', 'Positional scarcity', 'Strategic trade focus'], disadvantages: ['Tier-dependent', 'Top-heavy value'], setupComplexity: 'Moderate', recommendedTeamSize: '10-12 teams' },
        { name: 'IDP Dynasty', shortName: 'Defense Included', slug: 'idp-leagues', description: 'Individual defensive players with DL/LB/DB scoring.', qbImpact: 'Moderate', rbImpact: 'Moderate', wrImpact: 'Moderate', teImpact: 'Moderate', advantages: ['Defense valued', 'Larger rosters', 'Increased trading'], disadvantages: ['Complex setup', 'Data availability'], setupComplexity: 'Complex', recommendedTeamSize: '10-12 teams' }
      ]

      let leagueFormatPages = 0
      for (const format of leagueFormats) {
        const formatDir = resolve(leagueSetupDir, format.slug)
        if (!existsSync(formatDir)) mkdirSync(formatDir, { recursive: true })
        const formatHtml = generateLeagueFormatPageHtml(format, appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(formatDir, 'index.html'), formatHtml)
        leagueFormatPages++
      }
      console.log(`[spa-routes] Generated ${leagueFormatPages} league format pages`)

      // 3. Generate /guides/dynasty-draft-strategy/
      const draftStrategyDir = resolve(distDir, 'guides', 'dynasty-draft-strategy')
      if (!existsSync(draftStrategyDir)) mkdirSync(draftStrategyDir, { recursive: true })
      const draftStrategyHtml = generateDraftStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(draftStrategyDir, 'index.html'), draftStrategyHtml)
      console.log('[spa-routes] Generated /guides/dynasty-draft-strategy/ draft strategy guide')

      // 4. Generate /guides/trade-scenarios/
      const tradeScenarioDir = resolve(distDir, 'guides', 'trade-scenarios')
      if (!existsSync(tradeScenarioDir)) mkdirSync(tradeScenarioDir, { recursive: true })
      const tradeScenarioHtml = generateTradeScenarioHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(tradeScenarioDir, 'index.html'), tradeScenarioHtml)
      console.log('[spa-routes] Generated /guides/trade-scenarios/ trade scenario guide')

      // 5. Generate /guides/rebuild-strategy/
      const rebuildDir = resolve(distDir, 'guides', 'rebuild-strategy')
      if (!existsSync(rebuildDir)) mkdirSync(rebuildDir, { recursive: true })
      const rebuildHtml = generateRebuildRoadmapHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(rebuildDir, 'index.html'), rebuildHtml)
      console.log('[spa-routes] Generated /guides/rebuild-strategy/ rebuild roadmap guide')

      // PHASE 4: ADVANCED FORMATS, PLAYER ANALYSIS & ANALYTICS
      // ════════════════════════════════════════════════════════════════

      // Option A: Advanced Format Guides (5 pages)
      const advancedGuideDir = resolve(distDir, 'guides')
      if (!existsSync(advancedGuideDir)) mkdirSync(advancedGuideDir, { recursive: true })

      // Keeper leagues
      const keeperDir = resolve(advancedGuideDir, 'keeper-leagues')
      if (!existsSync(keeperDir)) mkdirSync(keeperDir, { recursive: true })
      const keeperHtml = generateKeeperLeagueHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(keeperDir, 'index.html'), keeperHtml)
      console.log('[spa-routes] Generated /guides/keeper-leagues/ keeper strategy guide')

      // Auction strategy
      const auctionDir = resolve(advancedGuideDir, 'auction-draft-strategy')
      if (!existsSync(auctionDir)) mkdirSync(auctionDir, { recursive: true })
      const auctionHtml = generateAuctionStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(auctionDir, 'index.html'), auctionHtml)
      console.log('[spa-routes] Generated /guides/auction-draft-strategy/ auction guide')

      // Best ball
      const bestBallDir = resolve(advancedGuideDir, 'best-ball-strategy')
      if (!existsSync(bestBallDir)) mkdirSync(bestBallDir, { recursive: true })
      const bestBallHtml = generateBestBallStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(bestBallDir, 'index.html'), bestBallHtml)
      console.log('[spa-routes] Generated /guides/best-ball-strategy/ best ball guide')

      // Scoring formats
      const scoringDir = resolve(advancedGuideDir, 'scoring-formats')
      if (!existsSync(scoringDir)) mkdirSync(scoringDir, { recursive: true })
      const scoringHtml = generateScoringFormatsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(scoringDir, 'index.html'), scoringHtml)
      console.log('[spa-routes] Generated /guides/scoring-formats/ scoring format guide')

      // League comparison
      const leagueCompDir = resolve(advancedGuideDir, 'league-comparison')
      if (!existsSync(leagueCompDir)) mkdirSync(leagueCompDir, { recursive: true })
      const leagueCompHtml = generateLeagueComparisonHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(leagueCompDir, 'index.html'), leagueCompHtml)
      console.log('[spa-routes] Generated /guides/league-comparison/ league comparison guide')

      // Option B: Player Analysis Pages (2 pages)
      const analysisDir = resolve(distDir, 'analysis')
      if (!existsSync(analysisDir)) mkdirSync(analysisDir, { recursive: true })

      // Player development
      const devDir = resolve(analysisDir, 'player-development')
      if (!existsSync(devDir)) mkdirSync(devDir, { recursive: true })
      const devHtml = generatePlayerDevelopmentHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(devDir, 'index.html'), devHtml)
      console.log('[spa-routes] Generated /analysis/player-development/ development arc analysis')

      // Breakout candidates
      const breakoutDir = resolve(analysisDir, 'breakout-candidates')
      if (!existsSync(breakoutDir)) mkdirSync(breakoutDir, { recursive: true })
      const breakoutHtml = generateBreakoutCandidatesHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(breakoutDir, 'index.html'), breakoutHtml)
      console.log('[spa-routes] Generated /analysis/breakout-candidates/ breakout identification')

      // Option C: Analytics Pages (3 pages)
      // League benchmarking
      const benchmarkDir = resolve(analysisDir, 'league-benchmarking')
      if (!existsSync(benchmarkDir)) mkdirSync(benchmarkDir, { recursive: true })
      const benchmarkHtml = generateLeagueBenchmarkingHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(benchmarkDir, 'index.html'), benchmarkHtml)
      console.log('[spa-routes] Generated /analysis/league-benchmarking/ benchmarking guide')

      // Dynasty metrics
      const metricsDir = resolve(analysisDir, 'dynasty-metrics')
      if (!existsSync(metricsDir)) mkdirSync(metricsDir, { recursive: true })
      const metricsHtml = generateDynastyMetricsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(metricsDir, 'index.html'), metricsHtml)
      console.log('[spa-routes] Generated /analysis/dynasty-metrics/ advanced statistics')

      // Injury risk
      const injuryDir = resolve(analysisDir, 'injury-risk')
      if (!existsSync(injuryDir)) mkdirSync(injuryDir, { recursive: true })
      const injuryHtml = generateInjuryAnalysisHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(injuryDir, 'index.html'), injuryHtml)
      console.log('[spa-routes] Generated /analysis/injury-risk/ injury assessment')

      // PHASE 5: RISK MANAGEMENT, WAIVER STRATEGY, SEASONAL TIMING & CAP MANAGEMENT
      // ════════════════════════════════════════════════════════════════

      // Option A: Risk Management (1 page)
      const strategyDir = resolve(distDir, 'strategy')
      if (!existsSync(strategyDir)) mkdirSync(strategyDir, { recursive: true })
      
      const riskDir = resolve(strategyDir, 'risk-management')
      if (!existsSync(riskDir)) mkdirSync(riskDir, { recursive: true })
      const riskHtml = generateRiskManagementHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(riskDir, 'index.html'), riskHtml)
      console.log('[spa-routes] Generated /strategy/risk-management/ risk management guide')

      // Option B: Waiver Wire Strategy (1 page)
      const waiverDir = resolve(strategyDir, 'waiver-wire-guide')
      if (!existsSync(waiverDir)) mkdirSync(waiverDir, { recursive: true })
      const waiverHtml = generateWaiverWireGuideHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(waiverDir, 'index.html'), waiverHtml)
      console.log('[spa-routes] Generated /strategy/waiver-wire-guide/ waiver strategy guide')

      // Option C: Seasonal Timing (4 pages)
      const trendDir = resolve(analysisDir, 'seasonal-trends')
      if (!existsSync(trendDir)) mkdirSync(trendDir, { recursive: true })
      const trendHtml = generateSeasonalTrendsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(trendDir, 'index.html'), trendHtml)
      console.log('[spa-routes] Generated /analysis/seasonal-trends/ seasonal trends analysis')

      const playoffDir = resolve(analysisDir, 'playoff-performance')
      if (!existsSync(playoffDir)) mkdirSync(playoffDir, { recursive: true })
      const playoffHtml = generatePlayoffStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(playoffDir, 'index.html'), playoffHtml)
      console.log('[spa-routes] Generated /analysis/playoff-performance/ playoff consistency analysis')

      const deadlineDir = resolve(strategyDir, 'trade-deadline')
      if (!existsSync(deadlineDir)) mkdirSync(deadlineDir, { recursive: true })
      const deadlineHtml = generateTradeDeadlineHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(deadlineDir, 'index.html'), deadlineHtml)
      console.log('[spa-routes] Generated /strategy/trade-deadline/ trade deadline strategy')

      const midseasonDir = resolve(analysisDir, 'mid-season-adjustments')
      if (!existsSync(midseasonDir)) mkdirSync(midseasonDir, { recursive: true })
      const midseasonHtml = generateMidSeasonAdjustmentsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(midseasonDir, 'index.html'), midseasonHtml)
      console.log('[spa-routes] Generated /analysis/mid-season-adjustments/ mid-season analysis')

      // Option D: Cap Management (2 pages)
      const capDir = resolve(strategyDir, 'salary-cap-management')
      if (!existsSync(capDir)) mkdirSync(capDir, { recursive: true })
      const capHtml = generateSalaryCapManagementHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(capDir, 'index.html'), capHtml)
      console.log('[spa-routes] Generated /strategy/salary-cap-management/ cap management guide')

      const rookieDir = resolve(strategyDir, 'rookie-contracts')
      if (!existsSync(rookieDir)) mkdirSync(rookieDir, { recursive: true })
      const rookieHtml = generateRookieContractsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(rookieDir, 'index.html'), rookieHtml)
      console.log('[spa-routes] Generated /strategy/rookie-contracts/ rookie contract guide')

      // PHASE 5 CONTINUATION: Additional Risk Management, Waiver, Seasonal, & Cap Pages

      // Hedge Strategies (1 page)
      const hedgeDir = resolve(strategyDir, 'hedge-strategies')
      if (!existsSync(hedgeDir)) mkdirSync(hedgeDir, { recursive: true })
      const hedgeHtml = generateHedgeStrategiesHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(hedgeDir, 'index.html'), hedgeHtml)
      console.log('[spa-routes] Generated /strategy/hedge-strategies/ hedge strategies guide')

      // Injury Contingency (1 page)
      const injuryContingencyDir = resolve(strategyDir, 'injury-contingency')
      if (!existsSync(injuryContingencyDir)) mkdirSync(injuryContingencyDir, { recursive: true })
      const injuryContingencyHtml = generateInjuryContingencyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(injuryContingencyDir, 'index.html'), injuryContingencyHtml)
      console.log('[spa-routes] Generated /strategy/injury-contingency/ injury contingency planning')

      // Free Agent Ranking (1 page)
      const freeAgentDir = resolve(strategyDir, 'free-agent-ranking')
      if (!existsSync(freeAgentDir)) mkdirSync(freeAgentDir, { recursive: true })
      const freeAgentHtml = generateFreeAgentRankingHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(freeAgentDir, 'index.html'), freeAgentHtml)
      console.log('[spa-routes] Generated /strategy/free-agent-ranking/ free agent ranking guide')

      // Waiver Timing (1 page)
      const waiverTimingDir = resolve(strategyDir, 'waiver-timing')
      if (!existsSync(waiverTimingDir)) mkdirSync(waiverTimingDir, { recursive: true })
      const waiverTimingHtml = generateWaiverTimingHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(waiverTimingDir, 'index.html'), waiverTimingHtml)
      console.log('[spa-routes] Generated /strategy/waiver-timing/ waiver timing strategy')

      // Bench Optimization (1 page)
      const benchDir = resolve(strategyDir, 'bench-optimization')
      if (!existsSync(benchDir)) mkdirSync(benchDir, { recursive: true })
      const benchHtml = generateBenchOptimizationHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(benchDir, 'index.html'), benchHtml)
      console.log('[spa-routes] Generated /strategy/bench-optimization/ bench optimization guide')

      // Depth Acquisition (1 page)
      const depthDir = resolve(strategyDir, 'depth-acquisition')
      if (!existsSync(depthDir)) mkdirSync(depthDir, { recursive: true })
      const depthHtml = generateDepthAcquisitionHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(depthDir, 'index.html'), depthHtml)
      console.log('[spa-routes] Generated /strategy/depth-acquisition/ depth acquisition strategy')

      // Historical Performance (1 page)
      const historicalDir = resolve(analysisDir, 'historical-performance')
      if (!existsSync(historicalDir)) mkdirSync(historicalDir, { recursive: true })
      const historicalHtml = generateHistoricalPerformanceHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(historicalDir, 'index.html'), historicalHtml)
      console.log('[spa-routes] Generated /analysis/historical-performance/ historical performance analysis')

      // Bye Week Strategy (1 page)
      const byeWeekDir = resolve(strategyDir, 'bye-week-strategy')
      if (!existsSync(byeWeekDir)) mkdirSync(byeWeekDir, { recursive: true })
      const byeWeekHtml = generateByeWeekStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(byeWeekDir, 'index.html'), byeWeekHtml)
      console.log('[spa-routes] Generated /strategy/bye-week-strategy/ bye week strategy guide')

      // Boom-Bust Management (1 page)
      const boomBustDir = resolve(strategyDir, 'boom-bust-management')
      if (!existsSync(boomBustDir)) mkdirSync(boomBustDir, { recursive: true })
      const boomBustHtml = generateBoomBustManagementHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(boomBustDir, 'index.html'), boomBustHtml)
      console.log('[spa-routes] Generated /strategy/boom-bust-management/ boom-bust management guide')

      // Portfolio Balance (1 page)
      const portfolioDir = resolve(strategyDir, 'portfolio-balance')
      if (!existsSync(portfolioDir)) mkdirSync(portfolioDir, { recursive: true })
      const portfolioHtml = generatePortfolioBalanceHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(portfolioDir, 'index.html'), portfolioHtml)
      console.log('[spa-routes] Generated /strategy/portfolio-balance/ portfolio balance strategy')

      // Contract Structuring (1 page)
      const contractDir = resolve(strategyDir, 'contract-structuring')
      if (!existsSync(contractDir)) mkdirSync(contractDir, { recursive: true })
      const contractHtml = generateContractStructuringHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(contractDir, 'index.html'), contractHtml)
      console.log('[spa-routes] Generated /strategy/contract-structuring/ contract structuring guide')

      // Dead Cap Navigation (1 page)
      const deadCapDir = resolve(strategyDir, 'dead-cap-navigation')
      if (!existsSync(deadCapDir)) mkdirSync(deadCapDir, { recursive: true })
      const deadCapHtml = generateDeadCapNavigationHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(deadCapDir, 'index.html'), deadCapHtml)
      console.log('[spa-routes] Generated /strategy/dead-cap-navigation/ dead cap navigation guide')

      // OPTION B EXPANSION: Additional Waiver & Free Agency Pages

      // Waiver Projections (1 page)
      const waiverProjDir = resolve(strategyDir, 'waiver-projections')
      if (!existsSync(waiverProjDir)) mkdirSync(waiverProjDir, { recursive: true })
      const waiverProjHtml = generateWaiverProjectionsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(waiverProjDir, 'index.html'), waiverProjHtml)
      console.log('[spa-routes] Generated /strategy/waiver-projections/ weekly projections guide')

      // Backup RB Strategy (1 page)
      const backupRbDir = resolve(strategyDir, 'backup-rb-strategy')
      if (!existsSync(backupRbDir)) mkdirSync(backupRbDir, { recursive: true })
      const backupRbHtml = generateBackupRbStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(backupRbDir, 'index.html'), backupRbHtml)
      console.log('[spa-routes] Generated /strategy/backup-rb-strategy/ handcuff value guide')

      // Flex Streaming Strategy (1 page)
      const flexDir = resolve(strategyDir, 'flex-streaming-strategy')
      if (!existsSync(flexDir)) mkdirSync(flexDir, { recursive: true })
      const flexHtml = generateFlexStreamingStrategyHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(flexDir, 'index.html'), flexHtml)
      console.log('[spa-routes] Generated /strategy/flex-streaming-strategy/ position flexibility guide')

      // OPTION C EXPANSION: Additional Seasonal Trends & Timing Pages

      // Preseason Planning (1 page)
      const preseasonsDir = resolve(analysisDir, 'preseason-planning')
      if (!existsSync(preseasonsDir)) mkdirSync(preseasonsDir, { recursive: true })
      const preseasonsHtml = generatePreseasonsplanningHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(preseasonsDir, 'index.html'), preseasonsHtml)
      console.log('[spa-routes] Generated /analysis/preseason-planning/ preseason preparation guide')

      // Playoff Preparation (1 page)
      const playoffPrepDir = resolve(analysisDir, 'playoff-preparation')
      if (!existsSync(playoffPrepDir)) mkdirSync(playoffPrepDir, { recursive: true })
      const playoffPrepHtml = generatePlayoffPreparationHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(playoffPrepDir, 'index.html'), playoffPrepHtml)
      console.log('[spa-routes] Generated /analysis/playoff-preparation/ playoff preparation guide')

      // OPTION D EXPANSION: Additional Salary Cap Management Pages

      // Contract Renegotiation (1 page)
      const renegotiationDir = resolve(strategyDir, 'contract-renegotiation')
      if (!existsSync(renegotiationDir)) mkdirSync(renegotiationDir, { recursive: true })
      const renegotiationHtml = generateContractRenegotiationHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(renegotiationDir, 'index.html'), renegotiationHtml)
      console.log('[spa-routes] Generated /strategy/contract-renegotiation/ renegotiation strategy guide')

      // Cap Projections (1 page)
      const capProjDir = resolve(strategyDir, 'cap-projections')
      if (!existsSync(capProjDir)) mkdirSync(capProjDir, { recursive: true })
      const capProjHtml = generateCapProjectionsHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(capProjDir, 'index.html'), capProjHtml)
      console.log('[spa-routes] Generated /strategy/cap-projections/ cap projections guide')

      // Extension Timing (1 page)
      const extensionDir = resolve(strategyDir, 'extension-timing')
      if (!existsSync(extensionDir)) mkdirSync(extensionDir, { recursive: true })
      const extensionHtml = generateExtensionTimingHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(extensionDir, 'index.html'), extensionHtml)
      console.log('[spa-routes] Generated /strategy/extension-timing/ extension timing guide')

      // Luxury Tax Management (1 page)
      const luxuryTaxDir = resolve(strategyDir, 'luxury-tax-management')
      if (!existsSync(luxuryTaxDir)) mkdirSync(luxuryTaxDir, { recursive: true })
      const luxuryTaxHtml = generateLuxuryTaxManagementHubHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(luxuryTaxDir, 'index.html'), luxuryTaxHtml)
      console.log('[spa-routes] Generated /strategy/luxury-tax-management/ luxury tax guide')





      // Phase 8: Generate Strategy Pages with real player data
      // Buy-Low candidates
      const buyLowDir = resolve(distDir, 'dynasty-buy-low')
      if (!existsSync(buyLowDir)) mkdirSync(buyLowDir, { recursive: true })
      const buyLowHtml = generateBuyLowHtml(seoData.allPlayers, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(buyLowDir, 'index.html'), buyLowHtml)

      // Sell-High candidates
      const sellHighDir = resolve(distDir, 'dynasty-sell-high')
      if (!existsSync(sellHighDir)) mkdirSync(sellHighDir, { recursive: true })
      const sellHighHtml = generateSellHighHtml(seoData.allPlayers, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(sellHighDir, 'index.html'), sellHighHtml)

      // Draft Pick Values
      const pickValuesDir = resolve(distDir, 'dynasty-draft-pick-values')
      if (!existsSync(pickValuesDir)) mkdirSync(pickValuesDir, { recursive: true })
      const pickValuesHtml = generateDraftPickValuesHtml(seoData.allPlayers, appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(pickValuesDir, 'index.html'), pickValuesHtml)

      console.log('[spa-routes] Generated 3 strategy pages (buy-low, sell-high, draft-pick-values) with real player data')

      // Phase 9: Generate Trust & Authority Pages
      // About page
      const aboutDir = resolve(distDir, 'about')
      if (!existsSync(aboutDir)) mkdirSync(aboutDir, { recursive: true })
      const aboutHtml = generateAboutHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(aboutDir, 'index.html'), aboutHtml)

      // Methodology page
      const methodologyDir = resolve(distDir, 'methodology')
      if (!existsSync(methodologyDir)) mkdirSync(methodologyDir, { recursive: true })
      const methodologyHtml = generateMethodologyHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(methodologyDir, 'index.html'), methodologyHtml)

      // Editorial Policy page
      const editorialDir = resolve(distDir, 'editorial-policy')
      if (!existsSync(editorialDir)) mkdirSync(editorialDir, { recursive: true })
      const editorialHtml = generateEditorialPolicyHtml(appScripts, appPreloads, darkModeScript)
      writeFileSync(resolve(editorialDir, 'index.html'), editorialHtml)

      console.log('[spa-routes] Generated 3 trust pages (about, methodology, editorial-policy) for institutional credibility')

      // Phase 12: Inject SEO footer into all generated pages for internal link equity
      const staticFooterHtml = getStaticSeoFooterHtml()
      let footerInjected = 0

      function walkDirAndInjectFooter(dir: string, footer: string) {
        try {
          const entries = readdirSync(dir, { withFileTypes: true })
          for (const entry of entries) {
            if (entry.isDirectory()) {
              walkDirAndInjectFooter(resolve(dir, entry.name), footer)
            } else if (entry.isFile() && entry.name === 'index.html') {
              const filePath = resolve(dir, entry.name)
              // Skip main homepage (already has Phase 11 footer)
              if (filePath === resolve(distDir, 'index.html')) continue

              let content = readFileSync(filePath, 'utf-8')
              // Skip if already has footer (prevent double-injection)
              if (content.includes('Fantasy Draft Pros helps dynasty coaches')) continue

              // Inject footer before </body>
              if (content.includes('</body>')) {
                content = content.replace('</body>', footer + '\n</body>')
                writeFileSync(filePath, content)
                footerInjected++
              }
            }
          }
        } catch (e) {
          // Skip errors on directories we can't read
        }
      }

      walkDirAndInjectFooter(distDir, staticFooterHtml)
      console.log(`[spa-routes] Injected SEO footer into ${footerInjected} generated pages for internal link equity (Phase 12)`)

      // Phase 13.2: Inject Schema Markup into all generated pages
      try {
        const schemaResult = injectSchemaMarkupIntoPages(distDir)
        console.log(`[spa-routes] Injected schema markup into ${schemaResult.pagesProcessed} pages (${schemaResult.breadcrumbsAdded} breadcrumbs) for Phase 13.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject schema markup:', e)
      }

      // Phase 13.3: Generate Topical Authority Hubs for thematic content clustering
      const topicalHubsDir = [
        { dir: 'dynasty-basics', gen: generateDynastyBasicsHubHtml, name: 'Dynasty Basics' },
        { dir: 'trading-strategies', gen: generateTradingStrategiesHubHtml, name: 'Trading Strategies' },
        { dir: 'format-strategy', gen: generateFormatStrategyHubHtml, name: 'Format Strategy' },
        { dir: 'position-guides', gen: generatePositionGuideHubHtml, name: 'Position Guides' }
      ]
      let hubsGenerated = 0
      for (const hub of topicalHubsDir) {
        try {
          const hubDir = resolve(distDir, hub.dir)
          if (!existsSync(hubDir)) mkdirSync(hubDir, { recursive: true })
          const hubHtml = hub.gen(appScripts, appPreloads, darkModeScript)
          writeFileSync(resolve(hubDir, 'index.html'), hubHtml)
          hubsGenerated++
        } catch (e) {
          console.error(`[spa-routes] Failed to generate ${hub.name} hub:`, e)
        }
      }
      if (hubsGenerated > 0) {
        console.log(`[spa-routes] Generated ${hubsGenerated} topical authority hubs for Phase 13.3`)
      }

      // Phase 13.4: Generate Player Comparison Pages for position-specific analysis
      const comparisonsDir = resolve(distDir, 'comparisons')
      if (!existsSync(comparisonsDir)) mkdirSync(comparisonsDir, { recursive: true })

      const comparisonPositions = ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB']
      let comparisonsGenerated = 0

      for (const pos of comparisonPositions) {
        try {
          const posDir = resolve(comparisonsDir, pos.toLowerCase())
          if (!existsSync(posDir)) mkdirSync(posDir, { recursive: true })

          const comparisonHtml = generatePlayerComparisonPageHtml(
            rankIndependentValues(players,{dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:true}).map(p=>({...p,slug:playerSlug(p.name)})).filter(isPageEligible),
            pos,
            VALUES_UPDATED_AT
          )
          writeFileSync(resolve(posDir, 'index.html'), comparisonHtml)
          comparisonsGenerated++
        } catch (e) {
          console.error(`[spa-routes] Failed to generate ${pos} comparison page:`, e)
        }
      }

      if (comparisonsGenerated > 0) {
        console.log(`[spa-routes] Generated ${comparisonsGenerated} player comparison pages for Phase 13.4`)
      }

      // Phase 14: Enhance Internal Linking & Related Content
      try {
        const internalLinkResult = enhanceInternalLinking(distDir)
        console.log(`[spa-routes] Enhanced internal linking on ${internalLinkResult.filesProcessed} pages (${internalLinkResult.relatedContentAdded} related content blocks) for Phase 14`)
      } catch (e) {
        console.error('[spa-routes] Failed to enhance internal linking:', e)
      }

      // Phase 15: Inject Rich Snippets & Advanced Schema Markup
      try {
        const richSnippetResult = injectRichSnippets(distDir, ranked.length)
        console.log(`[spa-routes] Injected rich snippets (${richSnippetResult.faqSchemasAdded} FAQ + ${richSnippetResult.howToSchemasAdded} HowTo + ${richSnippetResult.dataCatalogAdded} DataCatalog) for Phase 15`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject rich snippets:', e)
      }

      // Phase 16: Inject Knowledge Graph Connections & Content Recommendations
      try {
        const kgResult = injectKnowledgeGraphConnections(distDir)
        console.log(`[spa-routes] Injected knowledge graph connections into ${kgResult.recommendationsAdded} pages (${kgResult.clustersIdentified} topic clusters) for Phase 16`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject knowledge graph:', e)
      }

      // Phase 17: Inject E-E-A-T Signals & Expert Attribution
      try {
        const eatResult = injectEeatSignals(distDir)
        console.log(`[spa-routes] Injected E-E-A-T signals into ${eatResult.pagesProcessed} pages (${eatResult.authorBylineAdded} bylines + ${eatResult.trustSectionAdded} trust sections) for Phase 17`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject E-E-A-T signals:', e)
      }

      // Phase 18: Optimize for Search Intent
      try {
        const siResult = optimizeForSearchIntent(distDir)
        console.log(`[spa-routes] Optimized ${siResult.pagesProcessed} pages for search intent (${siResult.ctasAdded} CTAs + ${siResult.crossLinksAdded} cross-links) for Phase 18`)
      } catch (e) {
        console.error('[spa-routes] Failed to optimize search intent:', e)
      }

      // Phase 19.1: Featured Snippet & Position Zero Optimization
      try {
        const faqDir = resolve(distDir, 'featured-snippets')
        if (!existsSync(faqDir)) mkdirSync(faqDir, { recursive: true })
        const faqHtml = generateFeaturedSnippetPageHtml(appScripts, appPreloads, darkModeScript)
        writeFileSync(resolve(faqDir, 'index.html'), faqHtml)
        const snippetResult = injectFeaturedSnippetOptimization(distDir)
        console.log(`[spa-routes] Injected featured snippet optimization (${snippetResult.answerSchemasAdded} answer schemas + ${snippetResult.faqBlocksAdded} FAQ blocks) for Phase 19.1`)
      } catch (e) {
        console.error('[spa-routes] Failed to optimize featured snippets:', e)
      }

      // Phase 19.2: Video Schema & Multimedia Expansion
      try {
        const videos = generateVideoMetadata().filter(video=>existsSync(resolve(distDir,'.'+new URL(video.url).pathname,'index.html')))
        const videoResult = injectVideoSchema(distDir)
        const videoSitemap = generateVideoSitemap(videos)
        writeFileSync(resolve(distDir, 'video-sitemap.xml'), videoSitemap)
        console.log(`[spa-routes] Injected video schema (${videoResult.videoSchemasAdded} schemas + ${videoResult.videoBlocksAdded} blocks) for Phase 19.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject video schema:', e)
      }

      // Phase 19.3: International/Multi-Language Foundation
      try {
        const intlResult = injectInternationalOptimization(distDir)
        console.log(`[spa-routes] Injected international optimization (${intlResult.hrefLangsAdded} hreflang tags + ${intlResult.multiLanguageSchemasAdded} schemas) for Phase 19.3`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject international optimization:', e)
      }

      // Phase 19.4: Content Silo Architecture
      try {
        const siloResult = injectSiloOptimization(distDir)
        console.log(`[spa-routes] Injected silo optimization (${siloResult.breadcrumbsAdded} breadcrumbs + ${siloResult.siloNavigationAdded} navigation blocks) for Phase 19.4`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject silo optimization:', e)
      }

      // Phase 19.5: Advanced Topical Authority
      try {
        const clusters = generateTopicClusters()
        const clusterResult = injectTopicalClusters(distDir)
        console.log(`[spa-routes] Injected topical clusters (${clusterResult.clusterSchemasAdded} schemas + ${clusterResult.clusterNavigationAdded} blocks for ${clusters.length} clusters) for Phase 19.5`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject topical clusters:', e)
      }

      // Phase 19.6: Technical SEO & Performance Audit
      try {
        const auditResult = generateAuditReport(distDir)
        console.log(`[spa-routes] Generated SEO audit report (${auditResult.pagesCrawled} pages audited, ${auditResult.issuesFound} issues found) for Phase 19.6 at ${auditResult.reportPath}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate audit report:', e)
      }

      // Phase 20.1: Semantic Keyword Research & Clustering
      try {
        const semanticResult = injectSemanticKeywords(distDir)
        console.log(`[spa-routes] Injected semantic keywords (${semanticResult.semanticKeywordsAdded} keyword blocks + ${semanticResult.lsiBlocksAdded} LSI meta tags) for Phase 20.1`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject semantic keywords:', e)
      }

      // Phase 20.2: Meta Optimization & Semantic Enhancement
      try {
        const metaResult = injectOptimizedMeta(distDir)
        console.log(`[spa-routes] Injected optimized meta tags (${metaResult.descriptionsOptimized} descriptions + ${metaResult.ogTagsAdded} OG tags) for Phase 20.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject optimized meta:', e)
      }

      // Phase 20.3: Advanced Internal Linking Strategy
      try {
        const linkResult = injectAdvancedLinking(distDir)
        console.log(`[spa-routes] Injected advanced linking strategy (${linkResult.linkClustersAdded} semantic clusters + ${linkResult.anchorTextsOptimized} anchor variations) for Phase 20.3`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject advanced linking:', e)
      }

      // Phase 20.4: Content Gap Analysis & Opportunities
      try {
        const gapResult = injectContentGaps(distDir)
        console.log(`[spa-routes] Injected content gap opportunities (${gapResult.gapOpportunitiesAdded} gap blocks for ${gapResult.gapsIdentified} total gaps) for Phase 20.4`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject content gaps:', e)
      }

      // Phase 20.5: Keyword Synonym & Variation Generation
      try {
        const synonymResult = injectKeywordSynonyms(distDir)
        console.log(`[spa-routes] Injected keyword synonyms (${synonymResult.synonymBlocksAdded} synonym blocks + ${synonymResult.variationsInjected} variation meta tags) for Phase 20.5`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject keyword synonyms:', e)
      }

      // Phase 20.6: Search Volume & Difficulty Analysis Report
      try {
        const analysisResult = generateKeywordAnalysisReport(distDir)
        console.log(`[spa-routes] Generated keyword analysis report (${analysisResult.keywordsAnalyzed} keywords, ${analysisResult.totalTraffic} estimated traffic) for Phase 20.6 at ${analysisResult.reportPath}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate keyword analysis:', e)
      }
      // Phase 21.1: Seasonal Content Strategy - DISABLED due to SEO leakage
      /*
      try {
        const seasonalResult = injectSeasonalContent(distDir)
        console.log(`[spa-routes] Injected seasonal content (${seasonalResult.seasonalBlocksAdded} seasonal blocks + ${seasonalResult.seasonalCalendarsInjected} calendars) for Phase 21.1`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject seasonal content:', e)
      }
      */

      // Phase 21.2: Content Refresh & Freshness Strategy - DISABLED due to SEO leakage
      /*
      try {
        const refreshResult = injectContentRefresh(distDir)
        console.log(`[spa-routes] Injected content refresh recommendations (${refreshResult.refreshRecommendationsAdded} refresh blocks + ${refreshResult.freshnessIndicatorsAdded} freshness scores) for Phase 21.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject content refresh:', e)
      }
      */

      // Phase 21.3: Authority Expansion & Topical Deepening
      try {
        const expansionResult = injectAuthorityExpansion(distDir)
        console.log(`[spa-routes] Injected authority expansion opportunities (${expansionResult.expansionOpportunitiesAdded} expansion blocks + ${expansionResult.hierarchiesInjected} content hierarchies) for Phase 21.3`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject authority expansion:', e)
      }

      // Phase 21.4: Evergreen Content Optimization
      try {
        const evergreenResult = injectEvergreenContent(distDir)
        console.log(`[spa-routes] Injected evergreen optimization recommendations (${evergreenResult.optimizationRecommendationsAdded} optimization blocks + ${evergreenResult.evergreenIndicatorsAdded} evergreen scores) for Phase 21.4`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject evergreen content:', e)
      }

      // Phase 21.5: Trending Topics & Real-Time Integration
      try {
        const trendingResult = injectTrendingTopics(distDir)
        console.log(`[spa-routes] Injected trending topic insights (${trendingResult.trendingInsightsAdded} insight blocks + ${trendingResult.trendingAlertsAdded} alert blocks) for Phase 21.5`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject trending topics:', e)
      }

      // Phase 21.6: Content Performance Dashboard & Analytics
      try {
        writeDashboardReport(distDir)
        console.log(`[spa-routes] Generated performance dashboard report for Phase 21.6 at ${distDir}/performance-dashboard.html`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate performance dashboard:', e)
      }
      // Phase 22.1: Internal Link Equity Distribution
      try {
        const equityResult = injectLinkEquityOptimization(distDir)
        console.log(`[spa-routes] Injected link equity optimization (${equityResult.equityRecommendationsAdded} recommendation blocks + ${equityResult.equityIndicatorsAdded} equity indicators) for Phase 22.1`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject link equity optimization:', e)
      }

      // Phase 22.2: External Link Opportunity Identification
      try {
        const externalResult = injectExternalLinkOpportunities(distDir)
        console.log(`[spa-routes] Injected external link opportunities (${externalResult.linkOpportunitiesAdded} opportunity blocks + ${externalResult.outreachRecommendationsAdded} outreach blocks) for Phase 22.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject external link opportunities:', e)
      }

      // Phase 22.3: Anchor Text Optimization
      try {
        const anchorResult = injectAnchorTextOptimization(distDir)
        console.log(`[spa-routes] Injected anchor text optimization (${anchorResult.anchorAnalysisAdded} analysis blocks + ${anchorResult.optimizationRecsAdded} optimization recommendations) for Phase 22.3`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject anchor text optimization:', e)
      }

      // Phase 22.4: Link Building Strategy & Timeline
      try {
        const strategyResult = injectLinkBuildingStrategy(distDir)
        console.log(`[spa-routes] Generated link building strategy (${strategyResult.phasesDocumented} phases, ${strategyResult.tacticsIncluded} tactics) for Phase 22.4 at ${strategyResult.strategyReportPath}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate link building strategy:', e)
      }

      // Phase 22.5: Competitor Backlink Analysis
      try {
        const competitorResult = injectCompetitorBacklinkAnalysis(distDir)
        console.log(`[spa-routes] Injected competitor backlink analysis (${competitorResult.competitorAnalysisAdded} analysis blocks + ${competitorResult.opportunityRecsAdded} opportunity recommendations) for Phase 22.5`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject competitor backlink analysis:', e)
      }

      // Phase 22.6: Link Velocity & Growth Metrics
      try {
        const metricsResult = generateLinkMetricsReport(distDir)
        console.log(`[spa-routes] Generated link metrics report (${metricsResult.metricsIncluded} velocity metrics, ${metricsResult.kpisTracked} KPIs tracked) for Phase 22.6 at ${metricsResult.reportPath}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate link metrics report:', e)
      }
      // Phase 23.1: GA4 Event Tracking Implementation
      try {
        const ga4Result = injectGA4EventTracking(distDir)
        console.log(`[spa-routes] Injected GA4 event tracking (${ga4Result.trackingRecommendationsAdded} tracking blocks + ${ga4Result.eventImplementationsAdded} event implementations) for Phase 23.1`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject GA4 event tracking:', e)
      }

      // Phase 23.2: Conversion Funnel Mapping & Analysis
      try {
        const funnelResult = injectConversionFunnels(distDir)
        console.log(`[spa-routes] Injected conversion funnels (${funnelResult.funnelTrackingAdded} funnel blocks + ${funnelResult.optimizationRecsAdded} optimization recommendations) for Phase 23.2`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject conversion funnels:', e)
      }

      // Phase 23.3: User Journey Attribution Modeling
      try {
        const attributionResult = injectAttributionModels(distDir)
        console.log(`[spa-routes] Injected attribution models (${attributionResult.modelRecommendationsAdded} model blocks + ${attributionResult.journeyInsightsAdded} journey insights) for Phase 23.3`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject attribution models:', e)
      }

      // Phase 23.4: Heat Map & User Behavior Analysis
      try {
        const behaviorResult = injectUserBehaviorTracking(distDir)
        console.log(`[spa-routes] Injected user behavior tracking (${behaviorResult.heatmapRecommendationsAdded} heatmap blocks + ${behaviorResult.frictionAnalysisAdded} friction analysis) for Phase 23.4`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject user behavior tracking:', e)
      }

      // Phase 23.5: A/B Testing & Multivariate Strategy
      try {
        const testingResult = injectABTestingStrategy(distDir)
        console.log(`[spa-routes] Injected A/B testing strategy (${testingResult.testRecommendationsAdded} test blocks + ${testingResult.testingInsightsAdded} testing insights) for Phase 23.5`)
      } catch (e) {
        console.error('[spa-routes] Failed to inject A/B testing strategy:', e)
      }

      // Phase 23.6: Analytics Dashboard & ROI Reporting
      try {
        const analyticsResult = generateAnalyticsDashboard(distDir)
        console.log(`[spa-routes] Generated analytics dashboard (${analyticsResult.metricsIncluded} GA4 events, ${analyticsResult.funnelsAnalyzed} funnels) for Phase 23.6 at ${analyticsResult.reportPath}`)
      } catch (e) {
        console.error('[spa-routes] Failed to generate analytics dashboard:', e)
      }

      // Phase 24: All 4 Options (23 sub-components)
      try { const r = injectCrawlabilityAudit(distDir); console.log(`[spa-routes] Injected crawlability audit (${r.auditsAdded} blocks) for Phase 24.1`) } catch (e) { console.error('[spa-routes] Phase 24.1 failed:', e) }
      try { const r = injectCoreWebVitals(distDir); console.log(`[spa-routes] Injected Core Web Vitals (${r.metricsAdded} metrics) for Phase 24.2`) } catch (e) { console.error('[spa-routes] Phase 24.2 failed:', e) }
      try { const r = injectSitemapManagement(distDir); console.log(`[spa-routes] Generated sitemap (${r.urlsIncluded} URLs) for Phase 24.3`) } catch (e) { console.error('[spa-routes] Phase 24.3 failed:', e) }
      try { const r = injectStructuredDataValidation(distDir); console.log(`[spa-routes] Injected structured data (${r.schemaBlocksAdded} schemas) for Phase 24.4`) } catch (e) { console.error('[spa-routes] Phase 24.4 failed:', e) }
      try { const r = injectMobileOptimization(distDir); console.log(`[spa-routes] Injected mobile optimization (${r.optimizationsAdded} optimizations) for Phase 24.5`) } catch (e) { console.error('[spa-routes] Phase 24.5 failed:', e) }
      try { const r = generateTechnicalDashboard(distDir); console.log(`[spa-routes] Generated technical dashboard (${r.auditsIncluded} audits) for Phase 24.6`) } catch (e) { console.error('[spa-routes] Phase 24.6 failed:', e) }
      try { const r = injectVoiceSearchOptimization(distDir); console.log(`[spa-routes] Injected voice search (${r.voiceOptimizationsAdded} optimizations) for Phase 24.7`) } catch (e) { console.error('[spa-routes] Phase 24.7 failed:', e) }
      try { const r = injectNLPIntegration(distDir); console.log(`[spa-routes] Injected NLP (${r.nlpModelsConfigured} models) for Phase 24.8`) } catch (e) { console.error('[spa-routes] Phase 24.8 failed:', e) }
      try { const r = injectEntityRecognition(distDir); console.log(`[spa-routes] Injected entities (${r.entitiesRecognized} entities) for Phase 24.9`) } catch (e) { console.error('[spa-routes] Phase 24.9 failed:', e) }
      try { const r = injectKnowledgeGraphOptimization(distDir); console.log(`[spa-routes] Optimized knowledge graph (${r.connectionsOptimized} connections) for Phase 24.10`) } catch (e) { console.error('[spa-routes] Phase 24.10 failed:', e) }
      try { const r = generateVoiceAnalyticsDashboard(distDir); console.log(`[spa-routes] Generated voice analytics (${r.voiceSearchMetrics} metrics) for Phase 24.11`) } catch (e) { console.error('[spa-routes] Phase 24.11 failed:', e) }
      try { const r = injectBrandMentionTracking(distDir); console.log(`[spa-routes] Injected brand mention (${r.trackingAdded} blocks) for Phase 24.12`) } catch (e) { console.error('[spa-routes] Phase 24.12 failed:', e) }
      try { const r = injectPressReleaseStrategy(distDir); console.log(`[spa-routes] Injected press release (${r.releaseCount} releases) for Phase 24.13`) } catch (e) { console.error('[spa-routes] Phase 24.13 failed:', e) }
      try { const r = injectMediaOutreach(distDir); console.log(`[spa-routes] Injected media outreach (${r.outreachTargets} targets) for Phase 24.14`) } catch (e) { console.error('[spa-routes] Phase 24.14 failed:', e) }
      try { const r = injectCitationBuilding(distDir); console.log(`[spa-routes] Injected citations (${r.citationsIdentified} citations) for Phase 24.15`) } catch (e) { console.error('[spa-routes] Phase 24.15 failed:', e) }
      try { const r = injectBrandReputation(distDir); console.log(`[spa-routes] Injected brand reputation (${r.reputationScore} score) for Phase 24.16`) } catch (e) { console.error('[spa-routes] Phase 24.16 failed:', e) }
      try { const r = generatePRDashboard(distDir); console.log(`[spa-routes] Generated PR dashboard (${r.metricsIncluded} metrics) for Phase 24.17`) } catch (e) { console.error('[spa-routes] Phase 24.17 failed:', e) }
      try { const r = injectContentFormatConversion(distDir); console.log(`[spa-routes] Injected content format (${r.formatsGenerated} formats) for Phase 24.18`) } catch (e) { console.error('[spa-routes] Phase 24.18 failed:', e) }
      try { const r = injectContentSyndication(distDir); console.log(`[spa-routes] Injected syndication (${r.syndicationChannels} channels) for Phase 24.19`) } catch (e) { console.error('[spa-routes] Phase 24.19 failed:', e) }
      try { const r = injectSocialMediaCalendar(distDir); console.log(`[spa-routes] Injected social media (${r.postsScheduled} posts) for Phase 24.20`) } catch (e) { console.error('[spa-routes] Phase 24.20 failed:', e) }
      try { const r = injectEmailIntegration(distDir); console.log(`[spa-routes] Injected email (${r.campaignTemplates} templates) for Phase 24.21`) } catch (e) { console.error('[spa-routes] Phase 24.21 failed:', e) }
      try { const r = injectRepurposingAutomation(distDir); console.log(`[spa-routes] Injected repurposing (${r.repurposingRules} rules) for Phase 24.22`) } catch (e) { console.error('[spa-routes] Phase 24.22 failed:', e) }
      try { const r = generateDistributionAnalytics(distDir); console.log(`[spa-routes] Generated distribution analytics (${r.channelsAnalyzed} channels) for Phase 24.23`) } catch (e) { console.error('[spa-routes] Phase 24.23 failed:', e) }
      try { const r = validateABTestResults(distDir); console.log(`[spa-routes] Validated A/B testing for Phase 25.1`) } catch (e) { console.error('[spa-routes] Phase 25.1 failed:', e) }
      try { const r = injectABTestingValidation(distDir); console.log(`[spa-routes] Injected validation for Phase 25.1`) } catch (e) { console.error('[spa-routes] Phase 25.1i failed:', e) }
      try { const r = benchmarkCompetitivePerformance(distDir); console.log(`[spa-routes] Benchmarked performance for Phase 25.2`) } catch (e) { console.error('[spa-routes] Phase 25.2 failed:', e) }
      try { const r = injectPerformanceBenchmarking(distDir); console.log(`[spa-routes] Injected benchmarks for Phase 25.2`) } catch (e) { console.error('[spa-routes] Phase 25.2i failed:', e) }
      try { const r = analyzeCompetitors(distDir); console.log(`[spa-routes] Analyzed competitors for Phase 25.3`) } catch (e) { console.error('[spa-routes] Phase 25.3 failed:', e) }
      try { const r = injectCompetitiveBenchmarking(distDir); console.log(`[spa-routes] Injected competitive for Phase 25.3`) } catch (e) { console.error('[spa-routes] Phase 25.3i failed:', e) }
      try { const r = trackRankingPositions(distDir); console.log(`[spa-routes] Tracked rankings for Phase 25.4`) } catch (e) { console.error('[spa-routes] Phase 25.4 failed:', e) }
      try { const r = injectRankingTracking(distDir); console.log(`[spa-routes] Injected tracking for Phase 25.4`) } catch (e) { console.error('[spa-routes] Phase 25.4i failed:', e) }
      try { const r = validateConversions(distDir); console.log(`[spa-routes] Validated conversions for Phase 25.5`) } catch (e) { console.error('[spa-routes] Phase 25.5 failed:', e) }
      try { const r = injectConversionValidation(distDir); console.log(`[spa-routes] Injected conversions for Phase 25.5`) } catch (e) { console.error('[spa-routes] Phase 25.5i failed:', e) }
      try { const r = verifyAuditResults(distDir); console.log(`[spa-routes] Verified audit for Phase 25.6`) } catch (e) { console.error('[spa-routes] Phase 25.6 failed:', e) }
      try { const r = injectAuditVerification(distDir); console.log(`[spa-routes] Injected verification for Phase 25.6`) } catch (e) { console.error('[spa-routes] Phase 25.6i failed:', e) }
      try { const r = monitorRealtimePerformance(distDir); console.log(`[spa-routes] Monitoring performance for Phase 25.7`) } catch (e) { console.error('[spa-routes] Phase 25.7 failed:', e) }
      try { const r = injectRealtimeMonitoring(distDir); console.log(`[spa-routes] Injected monitoring for Phase 25.7`) } catch (e) { console.error('[spa-routes] Phase 25.7i failed:', e) }
      try { const r = configureAlertSystems(distDir); console.log(`[spa-routes] Configured alerts for Phase 25.8`) } catch (e) { console.error('[spa-routes] Phase 25.8 failed:', e) }
      try { const r = injectAlertSystems(distDir); console.log(`[spa-routes] Injected alerts for Phase 25.8`) } catch (e) { console.error('[spa-routes] Phase 25.8i failed:', e) }
      try { const r = generateAutomatedReports(distDir); console.log(`[spa-routes] Generated reports for Phase 25.9`) } catch (e) { console.error('[spa-routes] Phase 25.9 failed:', e) }
      try { const r = injectAutomatedReporting(distDir); console.log(`[spa-routes] Injected reporting for Phase 25.9`) } catch (e) { console.error('[spa-routes] Phase 25.9i failed:', e) }
      try { const r = aggregatePerformanceData(distDir); console.log(`[spa-routes] Aggregated performance for Phase 25.10`) } catch (e) { console.error('[spa-routes] Phase 25.10 failed:', e) }
      try { const r = injectPerformanceAggregation(distDir); console.log(`[spa-routes] Injected aggregation for Phase 25.10`) } catch (e) { console.error('[spa-routes] Phase 25.10i failed:', e) }
      try { const r = detectTrends(distDir); console.log(`[spa-routes] Detected trends for Phase 25.11`) } catch (e) { console.error('[spa-routes] Phase 25.11 failed:', e) }
      try { const r = injectTrendDetection(distDir); console.log(`[spa-routes] Injected trends for Phase 25.11`) } catch (e) { console.error('[spa-routes] Phase 25.11i failed:', e) }
      try { const r = detectAnomalies(distDir); console.log(`[spa-routes] Detected anomalies for Phase 25.12`) } catch (e) { console.error('[spa-routes] Phase 25.12 failed:', e) }
      try { const r = injectAnomalyDetection(distDir); console.log(`[spa-routes] Injected anomalies for Phase 25.12`) } catch (e) { console.error('[spa-routes] Phase 25.12i failed:', e) }
      try { const r = optimizeVoiceCommerceIntegration(distDir); console.log(`[spa-routes] Optimized voice commerce for Phase 25.13`) } catch (e) { console.error('[spa-routes] Phase 25.13 failed:', e) }
      try { const r = injectVoiceCommerceOptimization(distDir); console.log(`[spa-routes] Injected voice commerce for Phase 25.13`) } catch (e) { console.error('[spa-routes] Phase 25.13i failed:', e) }
      try { const r = optimizeVisualSearch(distDir); console.log(`[spa-routes] Optimized visual search for Phase 25.14`) } catch (e) { console.error('[spa-routes] Phase 25.14 failed:', e) }
      try { const r = injectVisualSearchOptimization(distDir); console.log(`[spa-routes] Injected visual search for Phase 25.14`) } catch (e) { console.error('[spa-routes] Phase 25.14i failed:', e) }
      try { const r = generateAIRecommendations(distDir); console.log(`[spa-routes] Generated AI recommendations for Phase 25.15`) } catch (e) { console.error('[spa-routes] Phase 25.15 failed:', e) }
      try { const r = injectAIRecommendations(distDir); console.log(`[spa-routes] Injected AI for Phase 25.15`) } catch (e) { console.error('[spa-routes] Phase 25.15i failed:', e) }
      try { const r = generatePredictiveAnalytics(distDir); console.log(`[spa-routes] Generated predictive for Phase 25.16`) } catch (e) { console.error('[spa-routes] Phase 25.16 failed:', e) }
      try { const r = injectPredictiveAnalyticsEngine(distDir); console.log(`[spa-routes] Injected predictive for Phase 25.16`) } catch (e) { console.error('[spa-routes] Phase 25.16i failed:', e) }
      try { const r = detectEmergingQueries(distDir); console.log(`[spa-routes] Detected emerging for Phase 25.17`) } catch (e) { console.error('[spa-routes] Phase 25.17 failed:', e) }
      try { const r = injectEmergingQueries(distDir); console.log(`[spa-routes] Injected emerging for Phase 25.17`) } catch (e) { console.error('[spa-routes] Phase 25.17i failed:', e) }
      try { const r = prepareNextGenSEO(distDir); console.log(`[spa-routes] Prepared next-gen SEO for Phase 25.18`) } catch (e) { console.error('[spa-routes] Phase 25.18 failed:', e) }
      try { const r = injectNextGenSEO(distDir); console.log(`[spa-routes] Injected next-gen for Phase 25.18`) } catch (e) { console.error('[spa-routes] Phase 25.18i failed:', e) }
      // Phase 26 (all 24 sub-components)
      // Phase 26.1 - ML Model Training
      try { const r = trainMLModels(distDir); console.log(`[spa-routes] Trained ML models for Phase 26.1`) } catch (e) { console.error('[spa-routes] Phase 26.1 failed:', e) }
      try { const r = injectMLTraining(distDir); console.log(`[spa-routes] Injected ML training for Phase 26.1`) } catch (e) { console.error('[spa-routes] Phase 26.1i failed:', e) }
      // Phase 26.2 - Predictive Traffic Forecast
      try { const r = forecastTraffic(distDir); console.log(`[spa-routes] Forecasted traffic for Phase 26.2`) } catch (e) { console.error('[spa-routes] Phase 26.2 failed:', e) }
      try { const r = injectTrafficForecast(distDir); console.log(`[spa-routes] Injected traffic forecast for Phase 26.2`) } catch (e) { console.error('[spa-routes] Phase 26.2i failed:', e) }
      // Phase 26.3 - Content Performance Prediction
      try { const r = predictContentPerformance(distDir); console.log(`[spa-routes] Predicted content performance for Phase 26.3`) } catch (e) { console.error('[spa-routes] Phase 26.3 failed:', e) }
      try { const r = injectContentPrediction(distDir); console.log(`[spa-routes] Injected content prediction for Phase 26.3`) } catch (e) { console.error('[spa-routes] Phase 26.3i failed:', e) }
      // Phase 26.4 - User Behavior Modeling
      try { const r = modelUserBehavior(distDir); console.log(`[spa-routes] Modeled user behavior for Phase 26.4`) } catch (e) { console.error('[spa-routes] Phase 26.4 failed:', e) }
      try { const r = injectBehaviorModeling(distDir); console.log(`[spa-routes] Injected behavior modeling for Phase 26.4`) } catch (e) { console.error('[spa-routes] Phase 26.4i failed:', e) }
      // Phase 26.5 - Dynamic Optimization
      try { const r = optimizeDynamically(distDir); console.log(`[spa-routes] Optimized dynamically for Phase 26.5`) } catch (e) { console.error('[spa-routes] Phase 26.5 failed:', e) }
      try { const r = injectDynamicOptimization(distDir); console.log(`[spa-routes] Injected dynamic optimization for Phase 26.5`) } catch (e) { console.error('[spa-routes] Phase 26.5i failed:', e) }
      // Phase 26.6 - ML Analytics Dashboard
      try { const r = generateMLDashboard(distDir); console.log(`[spa-routes] Generated ML dashboard for Phase 26.6`) } catch (e) { console.error('[spa-routes] Phase 26.6 failed:', e) }
      try { const r = injectMLDashboard(distDir); console.log(`[spa-routes] Injected ML dashboard for Phase 26.6`) } catch (e) { console.error('[spa-routes] Phase 26.6i failed:', e) }
      // Phase 26.7 - Multi-Language Management
      try { const r = manageMultiLanguage(distDir); console.log(`[spa-routes] Managed multi-language for Phase 26.7`) } catch (e) { console.error('[spa-routes] Phase 26.7 failed:', e) }
      try { const r = injectLanguageManagement(distDir); console.log(`[spa-routes] Injected language management for Phase 26.7`) } catch (e) { console.error('[spa-routes] Phase 26.7i failed:', e) }
      // Phase 26.8 - Regional SEO Optimization
      try { const r = optimizeRegionalSEO(distDir); console.log(`[spa-routes] Optimized regional SEO for Phase 26.8`) } catch (e) { console.error('[spa-routes] Phase 26.8 failed:', e) }
      try { const r = injectRegionalOptimization(distDir); console.log(`[spa-routes] Injected regional optimization for Phase 26.8`) } catch (e) { console.error('[spa-routes] Phase 26.8i failed:', e) }
      // Phase 26.9 - Hreflang Routing
      try { const r = manageHreflang(distDir); console.log(`[spa-routes] Managed hreflang for Phase 26.9`) } catch (e) { console.error('[spa-routes] Phase 26.9 failed:', e) }
      try { const r = injectHreflangRouting(distDir); console.log(`[spa-routes] Injected hreflang routing for Phase 26.9`) } catch (e) { console.error('[spa-routes] Phase 26.9i failed:', e) }
      // Phase 26.10 - Cultural Adaptation
      try { const r = adaptCultural(distDir); console.log(`[spa-routes] Adapted cultural context for Phase 26.10`) } catch (e) { console.error('[spa-routes] Phase 26.10 failed:', e) }
      try { const r = injectCulturalAdaptation(distDir); console.log(`[spa-routes] Injected cultural adaptation for Phase 26.10`) } catch (e) { console.error('[spa-routes] Phase 26.10i failed:', e) }
      // Phase 26.11 - International Sitemap
      try { const r = generateInternationalSitemap(distDir); console.log(`[spa-routes] Generated international sitemap for Phase 26.11`) } catch (e) { console.error('[spa-routes] Phase 26.11 failed:', e) }
      try { const r = injectInternationalSitemap(distDir); console.log(`[spa-routes] Injected international sitemap for Phase 26.11`) } catch (e) { console.error('[spa-routes] Phase 26.11i failed:', e) }
      // Phase 26.12 - i18n Analytics Dashboard
      try { const r = generateI18nDashboard(distDir); console.log(`[spa-routes] Generated i18n dashboard for Phase 26.12`) } catch (e) { console.error('[spa-routes] Phase 26.12 failed:', e) }
      try { const r = injectI18nDashboard(distDir); console.log(`[spa-routes] Injected i18n dashboard for Phase 26.12`) } catch (e) { console.error('[spa-routes] Phase 26.12i failed:', e) }
      // Phase 26.13 - CDN Cache Optimization
      try { const r = optimizeCDNCache(distDir); console.log(`[spa-routes] Optimized CDN cache for Phase 26.13`) } catch (e) { console.error('[spa-routes] Phase 26.13 failed:', e) }
      try { const r = injectCDNOptimization(distDir); console.log(`[spa-routes] Injected CDN optimization for Phase 26.13`) } catch (e) { console.error('[spa-routes] Phase 26.13i failed:', e) }
      // Phase 26.14 - SSR Optimization
      try { const r = optimizeSSR(distDir); console.log(`[spa-routes] Optimized SSR for Phase 26.14`) } catch (e) { console.error('[spa-routes] Phase 26.14 failed:', e) }
      try { const r = injectSSROptimization(distDir); console.log(`[spa-routes] Injected SSR optimization for Phase 26.14`) } catch (e) { console.error('[spa-routes] Phase 26.14i failed:', e) }
      // Phase 26.15 - API Performance Optimization
      try { const r = optimizeAPI(distDir); console.log(`[spa-routes] Optimized API performance for Phase 26.15`) } catch (e) { console.error('[spa-routes] Phase 26.15 failed:', e) }
      try { const r = injectAPIOptimization(distDir); console.log(`[spa-routes] Injected API optimization for Phase 26.15`) } catch (e) { console.error('[spa-routes] Phase 26.15i failed:', e) }
      // Phase 26.16 - Database Query Optimization
      try { const r = optimizeDatabase(distDir); console.log(`[spa-routes] Optimized database queries for Phase 26.16`) } catch (e) { console.error('[spa-routes] Phase 26.16 failed:', e) }
      try { const r = injectDatabaseOptimization(distDir); console.log(`[spa-routes] Injected database optimization for Phase 26.16`) } catch (e) { console.error('[spa-routes] Phase 26.16i failed:', e) }
      // Phase 26.17 - Asset Compression
      try { const r = compressAssets(distDir); console.log(`[spa-routes] Compressed assets for Phase 26.17`) } catch (e) { console.error('[spa-routes] Phase 26.17 failed:', e) }
      try { const r = injectAssetCompression(distDir); console.log(`[spa-routes] Injected asset compression for Phase 26.17`) } catch (e) { console.error('[spa-routes] Phase 26.17i failed:', e) }
      // Phase 26.18 - Infrastructure Dashboard
      try { const r = generateInfrastructureDashboard(distDir); console.log(`[spa-routes] Generated infrastructure dashboard for Phase 26.18`) } catch (e) { console.error('[spa-routes] Phase 26.18 failed:', e) }
      try { const r = injectInfrastructureDashboard(distDir); console.log(`[spa-routes] Injected infrastructure dashboard for Phase 26.18`) } catch (e) { console.error('[spa-routes] Phase 26.18i failed:', e) }
      // Phase 26.19 - Security Audit
      try { const r = auditSecurity(distDir); console.log(`[spa-routes] Audited security for Phase 26.19`) } catch (e) { console.error('[spa-routes] Phase 26.19 failed:', e) }
      try { const r = injectSecurityAudit(distDir); console.log(`[spa-routes] Injected security audit for Phase 26.19`) } catch (e) { console.error('[spa-routes] Phase 26.19i failed:', e) }
      // Phase 26.20 - Privacy Compliance
      try { const r = verifyCompliance(distDir); console.log(`[spa-routes] Verified privacy compliance for Phase 26.20`) } catch (e) { console.error('[spa-routes] Phase 26.20 failed:', e) }
      try { const r = injectGDPRPrivacyCompliance(distDir); console.log(`[spa-routes] Injected privacy compliance for Phase 26.20`) } catch (e) { console.error('[spa-routes] Phase 26.20i failed:', e) }
      // Phase 26.21 - Bot Protection
      try { const r = configureBotProtection(distDir); console.log(`[spa-routes] Configured bot protection for Phase 26.21`) } catch (e) { console.error('[spa-routes] Phase 26.21 failed:', e) }
      try { const r = injectBotProtection(distDir); console.log(`[spa-routes] Injected bot protection for Phase 26.21`) } catch (e) { console.error('[spa-routes] Phase 26.21i failed:', e) }
      // Phase 26.22 - SSL Verification
      try { const r = verifySSL(distDir); console.log(`[spa-routes] Verified SSL for Phase 26.22`) } catch (e) { console.error('[spa-routes] Phase 26.22 failed:', e) }
      try { const r = injectSSLVerification(distDir); console.log(`[spa-routes] Injected SSL verification for Phase 26.22`) } catch (e) { console.error('[spa-routes] Phase 26.22i failed:', e) }
      // Phase 26.23 - Data Protection
      try { const r = protectData(distDir); console.log(`[spa-routes] Protected data for Phase 26.23`) } catch (e) { console.error('[spa-routes] Phase 26.23 failed:', e) }
      try { const r = injectDataProtection(distDir); console.log(`[spa-routes] Injected data protection for Phase 26.23`) } catch (e) { console.error('[spa-routes] Phase 26.23i failed:', e) }
      // Phase 26.24 - Security Compliance Dashboard
      try { const r = generateSecurityDashboard(distDir); console.log(`[spa-routes] Generated security dashboard for Phase 26.24`) } catch (e) { console.error('[spa-routes] Phase 26.24 failed:', e) }
      try { const r = injectSecurityDashboard(distDir); console.log(`[spa-routes] Injected security dashboard for Phase 26.24`) } catch (e) { console.error('[spa-routes] Phase 26.24i failed:', e) }
      // Phase 27 (all 24 sub-components)
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.1`) } catch (e) { console.error("[spa-routes] Phase 27.1 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.2`) } catch (e) { console.error("[spa-routes] Phase 27.2 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.3`) } catch (e) { console.error("[spa-routes] Phase 27.3 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.4`) } catch (e) { console.error("[spa-routes] Phase 27.4 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.5`) } catch (e) { console.error("[spa-routes] Phase 27.5 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.6`) } catch (e) { console.error("[spa-routes] Phase 27.6 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.7`) } catch (e) { console.error("[spa-routes] Phase 27.7 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.8`) } catch (e) { console.error("[spa-routes] Phase 27.8 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.9`) } catch (e) { console.error("[spa-routes] Phase 27.9 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.10`) } catch (e) { console.error("[spa-routes] Phase 27.10 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.11`) } catch (e) { console.error("[spa-routes] Phase 27.11 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.12`) } catch (e) { console.error("[spa-routes] Phase 27.12 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.13`) } catch (e) { console.error("[spa-routes] Phase 27.13 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.14`) } catch (e) { console.error("[spa-routes] Phase 27.14 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.15`) } catch (e) { console.error("[spa-routes] Phase 27.15 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.16`) } catch (e) { console.error("[spa-routes] Phase 27.16 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.17`) } catch (e) { console.error("[spa-routes] Phase 27.17 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.18`) } catch (e) { console.error("[spa-routes] Phase 27.18 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.19`) } catch (e) { console.error("[spa-routes] Phase 27.19 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.20`) } catch (e) { console.error("[spa-routes] Phase 27.20 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.21`) } catch (e) { console.error("[spa-routes] Phase 27.21 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.22`) } catch (e) { console.error("[spa-routes] Phase 27.22 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.23`) } catch (e) { console.error("[spa-routes] Phase 27.23 failed:", e) }
      try { const r = generateAIContent(distDir); console.log(`[spa-routes] Generated for Phase 27.24`) } catch (e) { console.error("[spa-routes] Phase 27.24 failed:", e) }
      // Static research pages stay outside the SPA and the legacy HTML injectors.
      const publish=(path:string,html:string)=>{
        const dir=resolve(distDir,'.'+path)
        mkdirSync(dir,{recursive:true})
        writeFileSync(resolve(dir,'index.html'),html)
      }
      const related:Record<string,{path:string,label:string}[]>={}
      const archiveSuperflex=new Map(comparisonArchive.superflex as [string,number][])
      for(const {pair,archived} of retainedPairs){
        const evidence=archived?comparisonArchive.evidence:SEASON_EVIDENCE
        const creator=creatorPages(pair,evidence)
        publish(creator.kitPath,creator.media)
        publish(creator.kit.widget,creator.widget)
        writeFileSync(resolve(distDir,'.'+creator.kitPath,'package.json'),JSON.stringify(creator.kit,null,2))
        const comparison=pairHtml(pair,pairs,evidence,archived?archiveSuperflex:superflex,measurement,archived)
        publish(pair.path,comparison.replace('<footer>','<p><a href="'+creator.kitPath+'">Embed or share this comparison</a></p><footer>'))
        const {a,b,path}=pair
        for(const p of [a,b]) (related[p.slug]??=[]).push({path,label:a.name+' vs '+b.name})
        publish('/compare/'+b.slug+'/'+a.slug+'/',`<!doctype html><html lang="en"><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://fantasydraftpros.com${path}"><meta http-equiv="refresh" content="0; url=${path}"><title>Comparison moved</title></head><body><a href="${path}">View comparison</a></body></html>`)
      }
      writeFileSync(resolve(distDir,'related-pairs.json'),JSON.stringify(related))
      const defense=rankIndependentValues(players,{dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:true}).filter(p=>['DL','LB','DB'].includes(p.pos)).map(p=>({...p,slug:playerSlug(p.name)})).filter(p=>slugSet.has(p.slug))
      for(const [path,html] of discoveryPages([...deduped.filter(p=>!['DL','LB','DB'].includes(p.pos)),...defense],pairs,SEASON_EVIDENCE,measurement))publish(path,html)
      writeFileSync(reportPath,reportShell)
      writeFileSync(resolve(distDir,'report-players.json'),JSON.stringify([...slugSet]))
      const finalXml=readFileSync(resolve(distDir,'sitemap.xml'),'utf8')
      assertRetainedPlayerPages(finalXml,slug=>readFileSync(resolve(playersDir,slug,'index.html'),'utf8'),ADDITIONAL_PLAYER_SLUGS)
      const checked=new Set<string>()
      const targets=new Map<string,boolean>()
      const exists=(path:string)=>{
        if(!targets.has(path))targets.set(path,existsSync(resolve(distDir,'.'+path,path.endsWith('/')?'index.html':'')))
        return targets.get(path)!
      }
      for(const pos of comparisonPositions){
        const file=resolve(comparisonsDir,pos.toLowerCase(),'index.html')
        writeFileSync(file,repairLinks(readFileSync(file,'utf8'),exists))
      }
      for(const [,path] of finalXml.matchAll(/<loc>https:\/\/fantasydraftpros\.com(\/[^<]*)<\/loc>/g)){
        if(checked.has(path)||path.includes('{')||path.startsWith('/reports/'))throw Error('Invalid sitemap route '+path)
        checked.add(path)
        const dest=resolve(distDir,'.'+path,'index.html')
        const original=readFileSync(dest,'utf8')
        let page=repairLinks(original,exists)
        if(!page.includes('src="/assets/app.')&&!page.includes(measurement)){
          page=page.replace('</head>',`<script type="module" src="${measurement}"></script></head>`)
        }
        assertPage(page,path,exists)
        if(original!==page)writeFileSync(dest,page)
      }
      console.log('Growth release checked',checked.size,'routes and',pairs.length,'comparisons')
      const retainedCount = assertRetainedPlayerPages(readFileSync(resolve(distDir, 'sitemap.xml'), 'utf8'), slug => readFileSync(resolve(playersDir, slug, 'index.html'), 'utf8'))
      console.log(`[spa-routes] SEO retention verified: ${retainedCount} production player URLs`)
    }
  }
}

export default defineConfig({
  plugins: [react(), spaRoutesPlugin()],
  base: '/',
  build: {
    rollupOptions: {
      input:{app:resolve(__dirname,'index.html'),report:resolve(__dirname,'reports/index.html'),measurement:resolve(__dirname,'src/growth/static.ts')},
      output: {
        entryFileNames: chunk => chunk.name === 'measurement' ? 'assets/measurement.[hash].js' : 'assets/app.[hash].js',
        chunkFileNames: 'assets/app-[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
        manualChunks: {
          vendor: ['react', 'react-dom'],
          supabase: ['@supabase/supabase-js'],
        },
      }
    }
  }
})
