#pragma once
#include "CoreMinimal.h"
#include "Camera/CameraTypes.h"
#include "GameFramework/Character.h"
#include "ValleyWalker.generated.h"

class AValleySeat;
class ACameraActor;
class ULightComponent;
class USkyLightComponent;
class UExponentialHeightFogComponent;
class UStaticMeshComponent;
class UNiagaraSystem;
class UNiagaraComponent;

UCLASS()
class WINDVALLEY_API AValleyWalker : public ACharacter
{
    GENERATED_BODY()
public:
    AValleyWalker();
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    virtual void CalcCamera(float Dt, FMinimalViewInfo& Out) override;

    // Optional local Niagara systems. Assign in a character Blueprint after art review.
    UPROPERTY(EditDefaultsOnly, Category="Blossoms|Weather")
    TObjectPtr<UNiagaraSystem> Petals;
    UPROPERTY(EditDefaultsOnly, Category="Blossoms|Weather")
    TObjectPtr<UNiagaraSystem> Rain;
    UPROPERTY(EditDefaultsOnly, Category="Blossoms|Weather")
    TObjectPtr<UNiagaraSystem> Snow;

private:
    void Forward(float V);
    void Right(float V);
    void Lift(float V);
    void Wheel(float V);
    void LookX(float V);
    void LookY(float V);
    void Run();
    void Walk();
    void Rest();
    void Photograph();
    void TakePhoto();
    void NextHour();
    void ToggleClock();
    void NextWeather();
    void Low();
    void Medium();
    void High();
    void SetQuality(int32 Tier);
    void Illuminate();
    void StartSurvey();
    void SurveyFrame();
    void UseCamera(int32 Index);
    void View1(); void View2(); void View3(); void View4(); void View5(); void View6();

    FVector SafeLocation=FVector::ZeroVector;
    FVector PhotoLocation=FVector::ZeroVector;
    FVector PhotoIntent=FVector::ZeroVector;
    FRotator SavedLook=FRotator::ZeroRotator;
    float Lens=84.f;
    float SavedLens=84.f;
    float Hours=9.5f;
    float LightDelay=0.f;
    int32 Weather=0;
    bool bArrived=false;
    bool bCycle=true;
    bool bPhoto=false;
    bool bFast=false;
    TWeakObjectPtr<AValleySeat> Seat;
    TWeakObjectPtr<UStaticMeshComponent> RainField;
    TWeakObjectPtr<UStaticMeshComponent> SnowField;
    TWeakObjectPtr<ULightComponent> Sun;
    TWeakObjectPtr<USkyLightComponent> Sky;
    TWeakObjectPtr<UExponentialHeightFogComponent> Fog;
    TWeakObjectPtr<UNiagaraComponent> Precipitation;
    TArray<TWeakObjectPtr<ULightComponent>> Lanterns;
    TArray<TWeakObjectPtr<UStaticMeshComponent>> Windows;
    TArray<TWeakObjectPtr<ACameraActor>> Cameras;

    int32 SurveyIndex=-1;
    double SurveyStart=0,LastSample=0;
    TArray<double> Samples;
    FString SurveyDir;
    FString PendingShot;
    bool bAwaitingCapture=false;
};
