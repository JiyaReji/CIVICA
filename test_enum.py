import enum

class Status(str, enum.Enum):
    A = "a"
    B = "b"

def test():
    val = "a"
    print(f"Val: {val}, Status.A: {Status.A}")
    print(f"Val == Status.A: {val == Status.A}")
    print(f"Val == Status.A.value: {val == Status.A.value}")
    
    # Test normalization result
    STATUS_ALIASES = {"a": Status.A.value}
    norm = STATUS_ALIASES.get("a")
    print(f"Norm: {norm}, Status.A: {Status.A}")
    print(f"Norm == Status.A: {norm == Status.A}")

if __name__ == "__main__":
    test()
