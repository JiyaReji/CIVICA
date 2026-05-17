from decision_engine import get_issue_status
import sys

def main():
    print("\n" + "="*50)
    print("Comment Status Analyzer")
    print("="*50 + "\n")
    print("Please type your comment below and press Enter:\n")
    
    try:
        comment = input(">>> Enter your comment: ").strip()
        
        if not comment:
            print("\nError: Please enter a comment to analyze.")
            return
        
        print("\nAnalyzing comment...")
        status = get_issue_status([comment])
        print(f"\nFinal Issue Status: {status}")
        print("="*50 + "\n")
        
    except KeyboardInterrupt:
        print("\n\nOperation cancelled by user.")
        sys.exit(0)
    except Exception as e:
        print(f"\nError: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()
