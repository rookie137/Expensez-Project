"""
AI-powered services for expense categorization and fraud detection
"""
import re
import json
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional
from textblob import TextBlob
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from django.conf import settings
from django.utils import timezone
from .models import Expense, ExpenseCategory, AuditLog

class ExpenseCategorizationService:
    """AI service for automatic expense categorization"""
    
    def __init__(self):
        self.model = None
        self.categories = {}
        self._load_categories()
        self._train_model()
    
    def _load_categories(self):
        """Load expense categories and their keywords"""
        categories = ExpenseCategory.objects.filter(is_active=True)
        for category in categories:
            self.categories[category.name] = {
                'id': category.id,
                'keywords': category.keywords,
                'description': category.description
            }
    
    def _get_training_data(self) -> Tuple[List[str], List[str]]:
        """Generate training data from existing expenses and category keywords"""
        texts = []
        labels = []
        
        # Use existing categorized expenses
        expenses = Expense.objects.filter(category__isnull=False).select_related('category')
        for expense in expenses:
            text = f"{expense.vendor} {expense.description}"
            texts.append(text)
            labels.append(expense.category.name)
        
        # Augment with synthetic data from category keywords
        for category_name, category_data in self.categories.items():
            for keyword in category_data['keywords']:
                # Create synthetic descriptions
                synthetic_texts = [
                    f"{keyword} expense",
                    f"Payment to {keyword}",
                    f"{keyword} service charge",
                    f"Purchase from {keyword}"
                ]
                texts.extend(synthetic_texts)
                labels.extend([category_name] * len(synthetic_texts))
        
        return texts, labels
    
    def _train_model(self):
        """Train the categorization model"""
        texts, labels = self._get_training_data()
        
        if len(texts) < 10:  # Not enough data, use rule-based approach
            self.model = None
            return
        
        # Create and train the model
        self.model = Pipeline([
            ('tfidf', TfidfVectorizer(stop_words='english', max_features=1000)),
            ('classifier', MultinomialNB())
        ])
        
        try:
            self.model.fit(texts, labels)
        except Exception as e:
            print(f"Error training categorization model: {e}")
            self.model = None
    
    def categorize_expense(self, vendor: str, description: str) -> Tuple[Optional[str], float]:
        """
        Categorize an expense and return category with confidence score
        
        Args:
            vendor: Vendor name
            description: Expense description
            
        Returns:
            Tuple of (category_name, confidence_score)
        """
        text = f"{vendor} {description}".lower()
        
        # Try ML model first
        if self.model:
            try:
                prediction = self.model.predict([text])[0]
                probabilities = self.model.predict_proba([text])[0]
                confidence = max(probabilities)
                
                if confidence > 0.3:  # Minimum confidence threshold
                    return prediction, confidence
            except Exception as e:
                print(f"Error in ML categorization: {e}")
        
        # Fallback to rule-based categorization
        return self._rule_based_categorization(text)
    
    def _rule_based_categorization(self, text: str) -> Tuple[Optional[str], float]:
        """Rule-based categorization using keywords"""
        best_match = None
        best_score = 0.0
        
        for category_name, category_data in self.categories.items():
            score = 0.0
            keyword_count = len(category_data['keywords'])
            
            if keyword_count == 0:
                continue
                
            for keyword in category_data['keywords']:
                if keyword.lower() in text:
                    score += 1.0 / keyword_count
            
            if score > best_score:
                best_score = score
                best_match = category_name
        
        return best_match, best_score

class FraudDetectionService:
    """AI service for expense fraud detection"""
    
    def __init__(self):
        self.suspicious_patterns = [
            r'\b(cash|tip|gratuity)\b',  # Cash transactions
            r'\b(round|even)\s+amount\b',  # Round amounts
            r'\b(duplicate|copy|resubmit)\b',  # Duplicate indicators
        ]
    
    def analyze_expense(self, expense: Expense) -> Dict:
        """
        Analyze expense for fraud indicators
        
        Args:
            expense: Expense object to analyze
            
        Returns:
            Dictionary with fraud analysis results
        """
        fraud_indicators = []
        risk_score = 0.0
        
        # Check amount patterns
        amount_risk = self._check_amount_patterns(expense)
        risk_score += amount_risk['score']
        if amount_risk['indicators']:
            fraud_indicators.extend(amount_risk['indicators'])
        
        # Check timing patterns
        timing_risk = self._check_timing_patterns(expense)
        risk_score += timing_risk['score']
        if timing_risk['indicators']:
            fraud_indicators.extend(timing_risk['indicators'])
        
        # Check description patterns
        description_risk = self._check_description_patterns(expense)
        risk_score += description_risk['score']
        if description_risk['indicators']:
            fraud_indicators.extend(description_risk['indicators'])
        
        # Check user behavior patterns
        behavior_risk = self._check_user_behavior(expense)
        risk_score += behavior_risk['score']
        if behavior_risk['indicators']:
            fraud_indicators.extend(behavior_risk['indicators'])
        
        # Normalize risk score to 0-1 range
        risk_score = min(risk_score, 1.0)
        
        return {
            'fraud_score': risk_score,
            'risk_level': self._get_risk_level(risk_score),
            'indicators': fraud_indicators,
            'recommendations': self._get_recommendations(risk_score, fraud_indicators)
        }
    
    def _check_amount_patterns(self, expense: Expense) -> Dict:
        """Check for suspicious amount patterns"""
        indicators = []
        score = 0.0
        
        amount = float(expense.amount)
        
        # Round amounts are suspicious
        if amount == round(amount) and amount > 50:
            indicators.append("Round amount over $50")
            score += 0.2
        
        # Very high amounts
        if amount > 5000:
            indicators.append("High amount expense")
            score += 0.3
        
        # Check for duplicate amounts in recent history
        recent_expenses = Expense.objects.filter(
            owner=expense.owner,
            amount=expense.amount,
            created_at__gte=timezone.now() - timedelta(days=30)
        ).exclude(id=expense.id)
        
        if recent_expenses.exists():
            indicators.append("Duplicate amount in recent history")
            score += 0.4
        
        return {'score': score, 'indicators': indicators}
    
    def _check_timing_patterns(self, expense: Expense) -> Dict:
        """Check for suspicious timing patterns"""
        indicators = []
        score = 0.0
        
        # Weekend submissions might be suspicious
        if expense.created_at.weekday() >= 5:  # Saturday or Sunday
            indicators.append("Weekend submission")
            score += 0.1
        
        # Late night submissions
        if expense.created_at.hour < 6 or expense.created_at.hour > 22:
            indicators.append("Late night submission")
            score += 0.15
        
        # Multiple submissions in short time
        recent_count = Expense.objects.filter(
            owner=expense.owner,
            created_at__gte=expense.created_at - timedelta(hours=1),
            created_at__lte=expense.created_at + timedelta(hours=1)
        ).count()
        
        if recent_count > 3:
            indicators.append("Multiple submissions in short timeframe")
            score += 0.3
        
        return {'score': score, 'indicators': indicators}
    
    def _check_description_patterns(self, expense: Expense) -> Dict:
        """Check description for suspicious patterns"""
        indicators = []
        score = 0.0
        
        text = f"{expense.vendor} {expense.description}".lower()
        
        # Check for suspicious keywords
        for pattern in self.suspicious_patterns:
            if re.search(pattern, text):
                indicators.append(f"Suspicious keyword pattern: {pattern}")
                score += 0.2
        
        # Very short or generic descriptions
        if len(expense.description.strip()) < 10:
            indicators.append("Very short description")
            score += 0.15
        
        # Check sentiment (overly positive might be fabricated)
        blob = TextBlob(expense.description)
        if blob.sentiment.polarity > 0.8:
            indicators.append("Unusually positive description")
            score += 0.1
        
        return {'score': score, 'indicators': indicators}
    
    def _check_user_behavior(self, expense: Expense) -> Dict:
        """Check user behavior patterns"""
        indicators = []
        score = 0.0
        
        # Check user's expense frequency
        user_expenses = Expense.objects.filter(
            owner=expense.owner,
            created_at__gte=timezone.now() - timedelta(days=30)
        )
        
        monthly_count = user_expenses.count()
        monthly_total = sum(float(e.amount) for e in user_expenses)
        
        # Unusually high frequency
        if monthly_count > 50:
            indicators.append("High expense submission frequency")
            score += 0.2
        
        # Unusually high total
        if monthly_total > 10000:
            indicators.append("High monthly expense total")
            score += 0.25
        
        # Check for pattern deviations
        avg_amount = monthly_total / max(monthly_count, 1)
        if float(expense.amount) > avg_amount * 3:
            indicators.append("Amount significantly higher than user average")
            score += 0.3
        
        return {'score': score, 'indicators': indicators}
    
    def _get_risk_level(self, score: float) -> str:
        """Convert risk score to risk level"""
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
        """Generate recommendations based on risk analysis"""
        recommendations = []
        
        if score >= 0.8:
            recommendations.append("Immediate manual review required")
            recommendations.append("Request additional documentation")
            recommendations.append("Contact employee for clarification")
        elif score >= 0.6:
            recommendations.append("Enhanced review process recommended")
            recommendations.append("Verify with manager approval")
        elif score >= 0.4:
            recommendations.append("Standard review with attention to flagged items")
        
        if "Duplicate amount" in str(indicators):
            recommendations.append("Check for duplicate submissions")
        
        if "High amount" in str(indicators):
            recommendations.append("Verify business justification")
        
        return recommendations

class OCRService:
    """Service for extracting text from receipt images"""
    
    def __init__(self):
        self.confidence_threshold = 0.6
    
    def extract_receipt_data(self, image_path: str) -> Dict:
        """
        Extract structured data from receipt image
        
        Args:
            image_path: Path to receipt image
            
        Returns:
            Dictionary with extracted data
        """
        try:
            import pytesseract
            import cv2
            
            # Read and preprocess image
            image = cv2.imread(image_path)
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Apply image preprocessing for better OCR
            gray = cv2.medianBlur(gray, 3)
            
            # Extract text
            text = pytesseract.image_to_string(gray)
            confidence = pytesseract.image_to_data(gray, output_type=pytesseract.Output.DICT)
            
            # Calculate average confidence
            confidences = [int(conf) for conf in confidence['conf'] if int(conf) > 0]
            avg_confidence = sum(confidences) / len(confidences) if confidences else 0
            
            # Extract structured data
            extracted_data = self._parse_receipt_text(text)
            extracted_data['raw_text'] = text
            extracted_data['confidence'] = avg_confidence / 100.0  # Normalize to 0-1
            
            return extracted_data
            
        except ImportError:
            return {
                'error': 'OCR libraries not available',
                'raw_text': '',
                'confidence': 0.0
            }
        except Exception as e:
            return {
                'error': f'OCR processing failed: {str(e)}',
                'raw_text': '',
                'confidence': 0.0
            }
    
    def _parse_receipt_text(self, text: str) -> Dict:
        """Parse receipt text to extract structured data"""
        data = {
            'vendor': None,
            'amount': None,
            'date': None,
            'items': [],
            'tax': None
        }
        
        lines = text.split('\n')
        
        # Extract amount (look for currency symbols and decimal patterns)
        amount_pattern = r'[\$£€¥]\s*(\d+\.?\d*)'
        amounts = re.findall(amount_pattern, text)
        if amounts:
            # Usually the largest amount is the total
            data['amount'] = max([float(amt) for amt in amounts])
        
        # Extract date patterns
        date_patterns = [
            r'(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})',
            r'(\d{4}[/-]\d{1,2}[/-]\d{1,2})',
        ]
        
        for pattern in date_patterns:
            dates = re.findall(pattern, text)
            if dates:
                data['date'] = dates[0]
                break
        
        # Extract vendor (usually first few lines)
        if lines:
            # Remove empty lines and take first non-empty line as potential vendor
            non_empty_lines = [line.strip() for line in lines if line.strip()]
            if non_empty_lines:
                data['vendor'] = non_empty_lines[0]
        
        return data

# Service instances
categorization_service = ExpenseCategorizationService()
fraud_detection_service = FraudDetectionService()
ocr_service = OCRService()
