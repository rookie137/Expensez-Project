"""
Simplified AI services for demo purposes (without heavy ML dependencies)
"""
import re
import random
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta
from django.utils import timezone

class ExpenseCategorizationService:
    """Simple rule-based expense categorization"""
    
    def __init__(self):
        self.categories = {
            'Transportation': ['uber', 'lyft', 'taxi', 'flight', 'airline', 'bus', 'train', 'metro', 'parking', 'gas', 'fuel'],
            'Meals & Entertainment': ['restaurant', 'dinner', 'lunch', 'breakfast', 'coffee', 'starbucks', 'food', 'catering'],
            'Office Supplies': ['amazon', 'staples', 'office depot', 'supplies', 'paper', 'pens', 'laptop', 'monitor'],
            'Software & Subscriptions': ['software', 'license', 'subscription', 'saas', 'adobe', 'microsoft', 'google'],
            'Marketing & Advertising': ['marketing', 'advertising', 'facebook ads', 'google ads', 'promotion'],
            'Training & Education': ['training', 'course', 'education', 'conference', 'workshop', 'certification'],
            'Telecommunications': ['phone', 'mobile', 'internet', 'wifi', 'telecom', 'verizon', 'att'],
            'Professional Services': ['legal', 'lawyer', 'consultant', 'accounting', 'audit', 'professional'],
            'Utilities': ['electricity', 'gas', 'water', 'utility', 'bill', 'energy', 'power'],
            'Miscellaneous': ['other', 'misc', 'miscellaneous', 'various', 'general']
        }
    
    def categorize_expense(self, vendor: str, description: str) -> Tuple[Optional[str], float]:
        """Simple keyword-based categorization"""
        text = f"{vendor} {description}".lower()
        
        best_match = None
        best_score = 0.0
        
        for category_name, keywords in self.categories.items():
            score = 0.0
            for keyword in keywords:
                if keyword in text:
                    score += 1.0 / len(keywords)
            
            if score > best_score:
                best_score = score
                best_match = category_name
        
        # Add some randomness to simulate AI confidence
        confidence = min(best_score + random.uniform(0.1, 0.3), 1.0) if best_match else 0.0
        
        return best_match, confidence

class FraudDetectionService:
    """Simple fraud detection based on patterns"""
    
    def analyze_expense(self, expense) -> Dict:
        """Simple fraud analysis"""
        fraud_indicators = []
        risk_score = 0.0
        
        amount = float(expense.amount)
        
        # Round amounts are suspicious
        if amount == round(amount) and amount > 50:
            fraud_indicators.append("Round amount over $50")
            risk_score += 0.2
        
        # Very high amounts
        if amount > 5000:
            fraud_indicators.append("High amount expense")
            risk_score += 0.3
        
        # Cash transactions
        if 'cash' in expense.vendor.lower():
            fraud_indicators.append("Cash transaction")
            risk_score += 0.3
        
        # Generic vendors
        if any(word in expense.vendor.lower() for word in ['generic', 'unknown', 'misc']):
            fraud_indicators.append("Generic vendor name")
            risk_score += 0.4
        
        # Weekend submissions
        if expense.created_at.weekday() >= 5:
            fraud_indicators.append("Weekend submission")
            risk_score += 0.1
        
        # Very short descriptions
        if len(expense.description.strip()) < 10:
            fraud_indicators.append("Very short description")
            risk_score += 0.15
        
        risk_score = min(risk_score, 1.0)
        
        return {
            'fraud_score': risk_score,
            'risk_level': self._get_risk_level(risk_score),
            'indicators': fraud_indicators,
            'recommendations': self._get_recommendations(risk_score, fraud_indicators)
        }
    
    def _get_risk_level(self, score: float) -> str:
        if score >= 0.8:
            return "CRITICAL"
        elif score >= 0.6:
            return "HIGH"
        elif score >= 0.4:
            return "MEDIUM"
        elif score >= 0.2:
            return "LOW"
        else:
            return "MINIMAL"
    
    def _get_recommendations(self, score: float, indicators: List[str]) -> List[str]:
        recommendations = []
        
        if score >= 0.8:
            recommendations.append("Immediate manual review required")
            recommendations.append("Request additional documentation")
        elif score >= 0.6:
            recommendations.append("Enhanced review process recommended")
        elif score >= 0.4:
            recommendations.append("Standard review with attention to flagged items")
        
        return recommendations

class OCRService:
    """Mock OCR service for demo purposes"""
    
    def extract_receipt_data(self, image_path: str) -> Dict:
        """Mock OCR extraction"""
        # Simulate OCR processing with mock data
        mock_vendors = ['Starbucks', 'Uber', 'Amazon', 'Microsoft', 'Apple Store']
        mock_amounts = [15.50, 45.00, 89.99, 52.99, 199.99]
        
        return {
            'vendor': random.choice(mock_vendors),
            'amount': random.choice(mock_amounts),
            'date': datetime.now().strftime('%Y-%m-%d'),
            'confidence': random.uniform(0.7, 0.95),
            'raw_text': f'Mock OCR extracted text for {image_path}',
            'error': None
        }

# Service instances
categorization_service = ExpenseCategorizationService()
fraud_detection_service = FraudDetectionService()
ocr_service = OCRService()
