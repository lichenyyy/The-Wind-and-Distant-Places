#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ValleyProps.generated.h"

class UBoxComponent;
class UStaticMesh;
class UHierarchicalInstancedStaticMeshComponent;

UCLASS()
class WINDVALLEY_API AValleyCluster : public AActor
{
    GENERATED_BODY()
public:
    AValleyCluster();
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Blossoms")
    TObjectPtr<UHierarchicalInstancedStaticMeshComponent> Instances;
    UFUNCTION(BlueprintCallable, Category="Blossoms")
    int32 Populate(UStaticMesh* Asset, const TArray<FTransform>& Placements, int32 CullDistance, bool Shadows);
};

UCLASS()
class WINDVALLEY_API AValleyBlocker : public AActor
{
    GENERATED_BODY()
public:
    AValleyBlocker();
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Blossoms")
    TObjectPtr<UBoxComponent> BoundsBox;
    UFUNCTION(BlueprintCallable, Category="Blossoms")
    void SizeVolume(FVector HalfSize);
};

UCLASS()
class WINDVALLEY_API AValleySeat : public AActor
{
    GENERATED_BODY()
public:
    AValleySeat();
};
